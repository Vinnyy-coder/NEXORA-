import os
from pathlib import Path
from tempfile import TemporaryDirectory

from fastapi.testclient import TestClient

with TemporaryDirectory() as temporary:
    os.environ["DATA_DIR"] = temporary
    os.environ["APP_ENV"] = "development"
    from backend.main import app

    with TestClient(app) as learner, TestClient(app) as visitor:
        prefix = "/api/academy"
        headers = {"X-Nexora-Action": "1"}
        catalog = learner.get(prefix + "/catalog").json()
        assert len(catalog["categories"]) == 10
        assert len(catalog["courses"]) == 20
        assert all(sum(course["category"] == category for course in catalog["courses"]) == 2
                   for category in catalog["categories"])
        course_id = catalog["courses"][0]["id"]
        course_path = prefix + "/courses/" + course_id
        progress_path = prefix + "/learning/" + course_id
        assert learner.get("/academy").status_code == 200
        assert learner.get("/academy/learning").status_code == 200
        assert learner.get(f"/academy/courses/{course_id}/lessons/lesson-1").status_code == 200
        assert learner.get(course_path + "/lessons/lesson-1").status_code == 403
        assert learner.put(progress_path, json={}).status_code == 403
        assert learner.put(progress_path, json={}, headers=headers).json()["progress"] == 0
        assert learner.put(progress_path, json={}, headers=headers).json()["progress"] == 0
        assert len(list((Path(temporary) / "academy").glob("*.json"))) == 1
        assert visitor.get(prefix + "/learning").json() == {}
        lesson = learner.get(course_path + "/lessons/lesson-1").json()
        assert all(lesson[key] for key in ("body", "example", "exercise", "answer"))
        assert learner.put(progress_path + "/lessons/unknown", json={}, headers=headers).status_code == 404
        first = learner.put(progress_path + "/lessons/lesson-1", json={"completed": True}, headers=headers).json()
        assert first["progress"] == 50 and first["resume"] == "lesson-2"
        assert learner.put(progress_path + "/lessons/lesson-1", json={"completed": True}, headers=headers).json()["count"] == 1
        assert learner.put(progress_path + "/lessons/lesson-2", json={}, headers=headers).json()["last_lesson"] == "lesson-2"
        assert learner.put(progress_path + "/lessons/lesson-2", json={"completed": True}, headers=headers).json()["progress"] == 100
        assert learner.get(prefix + "/learning").json()[course_id]["progress"] == 100
        assert learner.put(progress_path + "/lessons/lesson-2", json={"completed": False}, headers=headers).json()["progress"] == 50

print("Nexora Academy checks passed.")
