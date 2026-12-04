import secrets
from hashlib import sha256
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Header, HTTPException, Query, Request, Response
from starlette.concurrency import run_in_threadpool

from ..config.settings import ADMIN_PASSWORD, DATA_DIR
from ..models.records import ChatInput, LeadInput, LoginInput, Status, StatusInput
from ..services.ai import reply
from ..services.storage import JsonStore

router = APIRouter(prefix="/api")
store = JsonStore(DATA_DIR)


def verify_action(action: Annotated[str | None, Header(alias="X-Nexora-Action")] = None):
    if action != "1":
        raise HTTPException(403, "Refresh the page and try again.")


def require_admin(request):
    if not request.session.get("admin"):
        raise HTTPException(401, "Admin sign-in required.")


@router.get("/health")
def health():
    return {"status": "ok"}


@router.post("/leads", status_code=201)
def create_lead(body: LeadInput, response: Response):
    lead, created = store.create_lead(body.model_dump(mode="json"))
    response.status_code = 201 if created else 200
    return {"id": lead["id"], "created_at": lead["created_at"]}


@router.post("/chat")
async def chat(body: ChatInput, request: Request):
    answer = await reply(body.message, body.history, request.headers.get("x-vercel-oidc-token"))
    await run_in_threadpool(store.record_conversation, str(body.conversation_id))
    return {"answer": answer}


@router.post("/admin/login")
def login(body: LoginInput, request: Request, action: Annotated[str | None, Header(alias="X-Nexora-Action")] = None):
    verify_action(action)
    if not ADMIN_PASSWORD:
        raise HTTPException(503, "Set ADMIN_PASSWORD on the server to enable admin access.")
    digest = lambda value: sha256(value.encode()).digest()
    if not secrets.compare_digest(digest(body.password), digest(ADMIN_PASSWORD)):
        raise HTTPException(401, "Incorrect password.")
    request.session.clear()
    request.session["admin"] = True
    return {"ok": True}


@router.post("/admin/logout")
def logout(request: Request, action: Annotated[str | None, Header(alias="X-Nexora-Action")] = None):
    verify_action(action)
    request.session.clear()
    return {"ok": True}


@router.get("/admin/dashboard")
def dashboard(request: Request, q: str = Query("", max_length=100), status: Status | None = None):
    require_admin(request)
    return store.dashboard(q.strip().casefold(), status)


@router.patch("/admin/leads/{lead_id}")
def update_lead(lead_id: UUID, body: StatusInput, request: Request,
                action: Annotated[str | None, Header(alias="X-Nexora-Action")] = None):
    require_admin(request)
    verify_action(action)
    lead = store.update_status(str(lead_id), body.status)
    if lead is None:
        raise HTTPException(404, "Lead not found.")
    return lead
