"""FastAPI application factory and cross-cutting middleware.

Wires presentation (routers) to the rest of the app and applies the security
posture required by the workspace standards: restrictive CORS, security
headers, a request-body size cap, generic error bodies with a correlation id,
and fail-fast validation of required secrets in production.
"""

from __future__ import annotations

import json
import logging
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from . import __version__
from .config import Settings, get_settings
from .crypto import valid_fernet_key
from .routers import (
    auth,
    comments,
    content,
    events,
    follows,
    github,
    me,
    notifications,
    posts,
    profile,
    students,
    ws,
)
from .services.exceptions import (
    ConflictError,
    ContentUnavailableError,
    ForbiddenError,
    NotFoundError,
)

logger = logging.getLogger("app")
if not logger.handlers:  # uvicorn only configures its own loggers
    _handler = logging.StreamHandler()
    _handler.setFormatter(logging.Formatter("%(levelname)s:%(name)s: %(message)s"))
    logger.addHandler(_handler)
    logger.setLevel(logging.INFO)

MAX_BODY_BYTES = 1 * 1024 * 1024  # 1 MiB
_UPLOAD_PATH = "/github/contribute"


def _max_body_bytes(path: str, settings: Settings) -> int:
    """Body cap for a request; only the upload route may exceed the default."""
    if path != _UPLOAD_PATH:
        return MAX_BODY_BYTES
    # Twice the file limit leaves room for base64 / JSON escaping of the file.
    return max(MAX_BODY_BYTES, 2 * settings.max_upload_bytes + 64 * 1024)


class _TooLarge(BaseException):  # not Exception: FastAPI turns those into a 400
    """Raised from ``receive`` once a request body passes its cap."""


class RequestGuardMiddleware:
    """Pure-ASGI guard run before routing:

    * caps the request body by BYTES ACTUALLY RECEIVED (a chunked upload has no
      ``Content-Length``, so the header alone is not enough);
    * rejects cross-site writes: a POST/PATCH/PUT/DELETE whose ``Origin`` is
      not the web app (browsers always send it; API clients send none).
    """

    _WRITE_METHODS = frozenset({"POST", "PATCH", "PUT", "DELETE"})

    def __init__(self, app, settings: Settings) -> None:
        self.app = app
        self.settings = settings
        self._allowed = {o.rstrip("/") for o in settings.cors_origins}

    async def __call__(self, scope, receive, send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        headers = {k.decode("latin-1").lower(): v.decode("latin-1") for k, v in scope["headers"]}
        limit = _max_body_bytes(scope["path"], self.settings)

        if scope["method"] in self._WRITE_METHODS:
            origin = headers.get("origin")
            if origin is not None and origin.rstrip("/") not in self._allowed:
                await self._reply(send, 403, "Origine non consentita.")
                return

        declared = headers.get("content-length")
        if declared is not None:
            try:
                too_big = int(declared) > limit
            except ValueError:
                await self._reply(send, 400, "Content-Length non valido.")
                return
            if too_big:
                await self._reply(send, 413, "Richiesta troppo grande.")
                return

        received = 0
        started = False

        async def counting_receive():
            nonlocal received
            message = await receive()
            if message["type"] == "http.request":
                received += len(message.get("body", b""))
                if received > limit:
                    raise _TooLarge
            return message

        async def tracking_send(message) -> None:
            nonlocal started
            if message["type"] == "http.response.start":
                started = True
            await send(message)

        try:
            await self.app(scope, counting_receive, tracking_send)
        except _TooLarge:
            if not started:
                await self._reply(send, 413, "Richiesta troppo grande.")

    @staticmethod
    async def _reply(send, status_code: int, detail: str) -> None:
        body = json.dumps({"detail": detail}).encode()
        await send(
            {
                "type": "http.response.start",
                "status": status_code,
                "headers": [
                    (b"content-type", b"application/json"),
                    (b"content-length", str(len(body)).encode()),
                ],
            }
        )
        await send({"type": "http.response.body", "body": body})


def _validate_production_secrets(settings: Settings) -> None:
    if not settings.is_production:
        return
    missing = [
        name
        for name, value in {
            "JWT_SECRET": settings.jwt_secret,
            "FORTY_TWO_UID": settings.forty_two_uid,
            "FORTY_TWO_SECRET": settings.forty_two_secret,
            "DATABASE_URL": settings.database_url,
        }.items()
        if not value
    ]
    if missing:
        raise RuntimeError(f"Missing required settings in production: {', '.join(missing)}")

    # The session cookie must be TLS-only in production, or it can be sent over
    # plain HTTP and hijacked. (SameSite=None also requires Secure.)
    if not settings.cookie_secure:
        raise RuntimeError("COOKIE_SECURE must be true in production")

    # A short JWT secret is brute-forceable; the token key must be its own,
    # valid Fernet key (not derived from the JWT secret).
    if len(settings.jwt_secret) < 32:
        raise RuntimeError("JWT_SECRET must be at least 32 characters in production")
    if not valid_fernet_key(settings.token_encryption_key):
        raise RuntimeError("TOKEN_ENCRYPTION_KEY must be a valid Fernet key in production")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    _validate_production_secrets(settings)
    if not settings.jwt_secret:
        logger.warning("JWT_SECRET is empty — set it in api/.env before issuing tokens.")
    logger.info("TRUSTED_PROXY_HOPS=%s", settings.trusted_proxy_hops)
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="42 Studenti API",
        description="This is not the official web app of the 42 network: it is only a web app for the 42 Roma community.",
        version=__version__,
        lifespan=lifespan,
        docs_url="/docs" if not settings.is_production else None,
        redoc_url=None,
    )

    app.add_middleware(RequestGuardMiddleware, settings=settings)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
    )

    @app.middleware("http")
    async def _limit_and_secure(request: Request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        # The content file endpoint proxies GitHub bytes the web app embeds (inline
        # PDFs in an <iframe>); it sets its own scoped frame-ancestors CSP, so we
        # skip the blanket X-Frame-Options: DENY only for it. Everything else
        # stays un-framable. (setdefault leaves the endpoint's own CSP intact.)
        path = request.url.path
        is_content_file = path.startswith("/content/") and path.endswith("/file")
        if not is_content_file:
            response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault(
            "Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'"
        )
        if settings.is_production:
            response.headers.setdefault(
                "Strict-Transport-Security", "max-age=63072000; includeSubDomains"
            )
        return response

    _register_error_handlers(app)

    app.include_router(auth.router)
    app.include_router(me.router)
    app.include_router(posts.router)
    app.include_router(comments.router)
    app.include_router(events.router)
    app.include_router(content.router)
    app.include_router(profile.router)
    app.include_router(students.router)
    app.include_router(follows.router)
    app.include_router(github.router)
    app.include_router(notifications.router)
    app.include_router(ws.router)

    @app.get("/health", tags=["meta"])
    async def health() -> dict[str, str]:
        return {"status": "ok", "service": "42-studenti-api", "version": __version__}

    return app


def _register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(NotFoundError)
    async def _not_found(request: Request, exc: NotFoundError) -> JSONResponse:
        return JSONResponse(status_code=404, content={"detail": str(exc) or "Non trovato."})

    @app.exception_handler(ContentUnavailableError)
    async def _content_unavailable(request: Request, exc: ContentUnavailableError) -> JSONResponse:
        return JSONResponse(
            status_code=502, content={"detail": str(exc) or "Contenuti non disponibili."}
        )

    @app.exception_handler(ForbiddenError)
    async def _forbidden(request: Request, exc: ForbiddenError) -> JSONResponse:
        return JSONResponse(
            status_code=403,
            content={"detail": str(exc) or "Nun te po' permette: è roba d'altri."},
        )

    @app.exception_handler(ConflictError)
    async def _conflict(request: Request, exc: ConflictError) -> JSONResponse:
        return JSONResponse(
            status_code=409,
            content={"detail": str(exc) or "Nun se po' fà: c'è 'n conflitto."},
        )

    @app.exception_handler(RequestValidationError)
    async def _validation(request: Request, exc: RequestValidationError) -> JSONResponse:
        # Keep only JSON-safe fields; drop ``ctx`` (may hold exception objects).
        errors = [
            {"loc": [str(p) for p in e.get("loc", [])], "msg": e.get("msg"), "type": e.get("type")}
            for e in exc.errors()
        ]
        return JSONResponse(
            status_code=422,
            content={"detail": "Dati non validi.", "errors": errors},
        )

    @app.exception_handler(StarletteHTTPException)
    async def _http(request: Request, exc: StarletteHTTPException) -> JSONResponse:
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})

    @app.exception_handler(Exception)
    async def _unhandled(request: Request, exc: Exception) -> JSONResponse:
        correlation_id = uuid.uuid4().hex
        # Log the detail server-side only; never leak internals to the client.
        logger.exception("Unhandled error [%s]", correlation_id)
        return JSONResponse(
            status_code=500,
            content={
                "detail": "Ao, 'nte impanicà! Qualcosa è andato storto.",
                "correlation_id": correlation_id,
            },
        )


app = create_app()
