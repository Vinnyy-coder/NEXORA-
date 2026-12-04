import json
import secrets
from pathlib import Path
from typing import Annotated, Literal
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from itsdangerous import BadData, URLSafeTimedSerializer
from pydantic import BaseModel, Field

from ..config.settings import DATA_DIR, PRODUCTION, SESSION_SECRET
from ..routes.api import verify_action
from ..services.storage import JsonStore, timestamp

router = APIRouter(prefix="/api/academy")
CATALOG = {
    course["id"]: course
    for file in sorted((Path(__file__).parent / "content").glob("courses-*.json"))
    for course in json.loads(file.read_text(encoding="utf-8"))
}
COOKIE = "nexora_academy"
MAX_AGE = 365 * 86400
SIGNER = URLSafeTimedSerializer(SESSION_SECRET or secrets.token_urlsafe(48), salt="academy-learner")


def lessons(course):
    return [lesson for module in course["modules"] for lesson in module["lessons"]]


def summary(course):
    return {**{key: value for key, value in course.items() if key != "modules"},
            "lesson_count": len(lessons(course))}


def get_course(course_id):
    if course_id not in CATALOG:
        raise HTTPException(404, "Course not found.")
    return CATALOG[course_id]


def learner(request):
    try:
        token = SIGNER.loads(request.cookies.get(COOKIE, ""), max_age=MAX_AGE)
        return str(UUID(token))
    except (BadData, TypeError, ValueError):
        return None


class AcademyStore(JsonStore):
    def state(self, learner_id):
        if not learner_id:
            return {}
        with self.transaction():
            return self._read(f"{learner_id}.json", {})

    def update(self, learner_id, course_id, lesson_id=None, completed=None):
        with self.transaction():
            state = self._read(f"{learner_id}.json", {})
            if lesson_id is not None and course_id not in state:
                raise HTTPException(409, "Enroll before saving lesson progress.")
            enrollment = state.setdefault(course_id, {"enrolled_at": timestamp(), "completed": [], "last_lesson": None})
            if lesson_id is not None:
                enrollment["last_lesson"] = lesson_id
                if completed is True and lesson_id not in enrollment["completed"]:
                    enrollment["completed"].append(lesson_id)
                if completed is False and lesson_id in enrollment["completed"]:
                    enrollment["completed"].remove(lesson_id)
            self._write(f"{learner_id}.json", state)
            return state


store = AcademyStore(DATA_DIR / "academy")


def learning_view(state):
    records = {}
    for course_id, enrollment in state.items():
        if course_id not in CATALOG:
            continue
        ids = [lesson["id"] for lesson in lessons(CATALOG[course_id])]
        completed = [lesson_id for lesson_id in ids if lesson_id in enrollment["completed"]]
        last = enrollment["last_lesson"]
        remaining = [lesson_id for lesson_id in ids if lesson_id not in completed]
        resume = last if last in remaining else None
        if resume is None and last in ids:
            resume = next((item for item in ids[ids.index(last) + 1:] if item in remaining), None)
        records[course_id] = {
            **enrollment, "completed": completed, "count": len(completed),
            "progress": round(len(completed) / len(ids) * 100),
            "resume": resume or (remaining or ids)[0],
        }
    return records


class ProgressInput(BaseModel):
    completed: Annotated[bool | None, Field(strict=True)] = None


@router.get("/catalog")
def catalog():
    courses = list(CATALOG.values())
    return {"courses": [summary(course) for course in courses],
            "categories": list(dict.fromkeys(course["category"] for course in courses)),
            "recent": [course["id"] for course in reversed(courses[-3:])]}


@router.get("/courses/{course_id}")
def course_detail(course_id: str):
    course = get_course(course_id)
    return {**summary(course), "objectives": [f"Explain and apply {lesson['title'].lower()}." for lesson in lessons(course)],
            "modules": [{"title": module["title"], "lessons": [
                {"id": lesson["id"], "title": lesson["title"]} for lesson in module["lessons"]
            ]} for module in course["modules"]]}


@router.get("/courses/{course_id}/lessons/{lesson_id}")
def lesson_detail(course_id: str, lesson_id: str, request: Request):
    course = get_course(course_id)
    lesson = next((item for item in lessons(course) if item["id"] == lesson_id), None)
    if not lesson:
        raise HTTPException(404, "Lesson not found.")
    if course_id not in store.state(learner(request)):
        raise HTTPException(403, "Enroll in the course to open a lesson.")
    return lesson


@router.get("/learning")
def my_learning(request: Request):
    return learning_view(store.state(learner(request)))


@router.put("/learning/{course_id}", dependencies=[Depends(verify_action)])
def enroll(course_id: str, request: Request, response: Response):
    get_course(course_id)
    identifier = learner(request) or str(uuid4())
    state = store.update(identifier, course_id)
    response.set_cookie(COOKIE, SIGNER.dumps(identifier), httponly=True, secure=PRODUCTION,
                        samesite="lax", max_age=MAX_AGE)
    return learning_view(state)[course_id]


@router.put("/learning/{course_id}/lessons/{lesson_id}", dependencies=[Depends(verify_action)])
def save_progress(course_id: str, lesson_id: str, body: ProgressInput, request: Request):
    course = get_course(course_id)
    if not any(item["id"] == lesson_id for item in lessons(course)):
        raise HTTPException(404, "Lesson not found.")
    identifier = learner(request)
    if not identifier:
        raise HTTPException(409, "Enroll before saving lesson progress.")
    return learning_view(store.update(identifier, course_id, lesson_id, body.completed))[course_id]
