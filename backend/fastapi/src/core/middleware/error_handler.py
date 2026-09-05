from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from shared.helpers.errors import AppError


def register_exception_handlers(app: FastAPI) -> None:
    """Global exception handlers — mirror của Express errorHandler middleware."""

    @app.exception_handler(AppError)
    async def app_error_handler(request: Request, exc: AppError):
        response = {"error": exc.message}

        # Thêm các field tuỳ chỉnh nếu có (vd: email_not_verified)
        if exc.email_not_verified:
            response["email_not_verified"] = True

        return JSONResponse(status_code=exc.status_code, content=response)

    @app.exception_handler(RequestValidationError)
    async def validation_error_handler(request: Request, exc: RequestValidationError):
        # FastAPI/Pydantic mặc định trả 422 (thay vì 400 như Express/Zod)
        return JSONResponse(status_code=422, content={"error": "Dữ liệu không hợp lệ."})

    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(request: Request, exc: StarletteHTTPException):
        if exc.status_code == 404:
            return JSONResponse(status_code=404, content={"error": "Không tìm thấy endpoint."})
        return JSONResponse(status_code=exc.status_code, content={"error": str(exc.detail)})

    from asyncpg.exceptions import UniqueViolationError

    @app.exception_handler(UniqueViolationError)
    async def unique_violation_handler(request: Request, exc: UniqueViolationError):
        constraint = getattr(exc, "constraint_name", "") or ""
        mapping = {
            "users_email_key": "Email đã được sử dụng.",
            "users_username_key": "Tên người dùng đã tồn tại.",
            "users_phone_key": "Số điện thoại đã được sử dụng.",
        }
        message = mapping.get(constraint) or "Dữ liệu bị trùng lặp."
        return JSONResponse(status_code=409, content={"error": message})

    @app.exception_handler(Exception)
    async def unhandled_error_handler(request: Request, exc: Exception):
        import os

        detail = (
            "Lỗi máy chủ. Vui lòng thử lại."
            if os.environ.get("NODE_ENV") == "production"
            else str(exc)
        )
        return JSONResponse(status_code=500, content={"error": detail})
