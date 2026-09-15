import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone

import uvicorn
from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from core.database.connection import close_pool, init_pool
from core.middleware.error_handler import register_exception_handlers
from core.middleware.rate_limiters import limiter
from features.auth.routes.auth_router import router as auth_router
from features.payment.routes.payment_router import router as payment_router
from features.payment.routes.webhook_router import router as webhook_router
from features.activity.routes.activity_router import router as activity_router
from features.blocks.routes.block_router import router as blocks_router
from features.audit.routes.audit_router import router as audit_router
from features.reports.routes.report_router import router as reports_router
from features.ratings.routes.rating_router import router as ratings_router
from features.feedback.routes.feedback_router import router as feedback_router
from features.profile.routes.profile_router import router as profile_router
from features.i18n.routes.i18n_router import router as i18n_router
from features.notifications.routes.notification_router import router as notification_router
from features.notifications.routes.device_router import router as device_router
from features.messages.routes.message_router import router as message_router
from features.plans.routes.plan_router import router as plan_router
from features.upload.routes.upload_router import router as upload_router
from features.upload.services.cleanup_job import start_cleanup_job
from features.audit.event_handlers import register_audit_event_handlers
from features.notifications.event_handlers import register_notification_event_handlers

# Socket.IO infra + feature socket handlers (import để đăng ký event, side-effect)
from core.socket.server import init_socket
import features.notifications.socket  # noqa: F401
import features.messages.socket  # noqa: F401

load_dotenv()
register_audit_event_handlers()
register_notification_event_handlers()


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_pool()
    start_cleanup_job()  # upload: dọn temp_uploads mồ côi định kỳ
    yield
    await close_pool()


def create_app() -> FastAPI:
    app = FastAPI(title="Auth + Payment Boilerplate", version="1.0.0", lifespan=lifespan)

    # Rate limiting (slowapi)
    app.state.limiter = limiter
    app.add_middleware(SlowAPIMiddleware)

    async def rate_limit_handler(request: Request, exc: RateLimitExceeded) -> JSONResponse:
        message = getattr(exc, "detail", None) or "Quá nhiều yêu cầu. Vui lòng thử lại sau 15 phút."
        return JSONResponse(status_code=429, content={"error": message})

    app.add_exception_handler(RateLimitExceeded, rate_limit_handler)

    # CORS
    origins = [o.strip() for o in os.environ.get("ALLOWED_ORIGINS", "*").split(",") if o.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(app)

    # Routers
    app.include_router(auth_router)
    app.include_router(payment_router)
    app.include_router(webhook_router)
    app.include_router(activity_router)
    app.include_router(blocks_router)
    app.include_router(audit_router)
    app.include_router(reports_router)
    app.include_router(ratings_router)
    app.include_router(feedback_router)
    app.include_router(profile_router)
    app.include_router(i18n_router)
    app.include_router(notification_router)
    app.include_router(device_router)
    app.include_router(message_router)
    app.include_router(plan_router)
    app.include_router(upload_router)

    # Health check
    @app.get("/health")
    async def health():
        return {"status": "ok", "timestamp": datetime.now(timezone.utc).isoformat()}

    return app


fastapi_app = create_app()
# `app` = Socket.IO ASGI (phục vụ /socket.io/, còn lại forward sang FastAPI).
# Test/TestClient dùng `fastapi_app`.
app = init_socket(fastapi_app)


if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=int(os.environ.get("PORT", "3000")),
        reload=True,
    )
