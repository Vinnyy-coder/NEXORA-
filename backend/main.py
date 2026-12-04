import logging
import re
import secrets

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.sessions import SessionMiddleware

from .academy.routes import router as academy_router
from .config.settings import PRODUCTION, ROOT, SESSION_SECRET
from .routes.api import router
from .services.storage import StorageError

app = FastAPI(title="Nexora AI", docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(SessionMiddleware, secret_key=SESSION_SECRET or secrets.token_urlsafe(48),
                   https_only=PRODUCTION, max_age=3600, session_cookie="nexora_session")
app.include_router(router)
app.include_router(academy_router)
dist = ROOT / "frontend" / "dist"
hashed_asset = re.compile(r"/assets/[^/]+-[\w-]{8}\.[a-z0-9]+")
if (dist / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")


@app.middleware("http")
async def response_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    path = request.url.path
    if path.startswith("/api") or response.status_code >= 400:
        response.headers["Cache-Control"] = "no-store"
    elif response.status_code in (200, 206, 304) and hashed_asset.fullmatch(path):
        response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    return response


@app.exception_handler(StorageError)
async def storage_error(request, exc):
    logging.getLogger(__name__).error("JSON storage operation failed: %s", exc)
    return JSONResponse({"detail": "Storage is temporarily unavailable. Please try again."}, status_code=503)


@app.get("/", include_in_schema=False)
@app.get("/assistant", include_in_schema=False)
@app.get("/admin", include_in_schema=False)
@app.get("/academy", include_in_schema=False)
@app.get("/academy/{academy_path:path}", include_in_schema=False)
def frontend():
    index = dist / "index.html"
    if not index.is_file():
        return JSONResponse({"detail": "Build the frontend with npm run build, or use the Vite dev server."}, status_code=503)
    return FileResponse(index, headers={"Cache-Control": "no-store"})
