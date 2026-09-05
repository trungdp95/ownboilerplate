# Custom error classes for HTTP status codes
# Mirror của shared/helpers/errors.js


class AppError(Exception):
    def __init__(
        self,
        message: str = "Lỗi máy chủ.",
        status_code: int = 500,
        email_not_verified: bool = False,
    ):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.email_not_verified = email_not_verified


class BadRequestError(AppError):
    def __init__(self, message: str = "Bad Request"):
        super().__init__(message, 400)


class UnauthorizedError(AppError):
    def __init__(self, message: str = "Unauthorized"):
        super().__init__(message, 401)


class ForbiddenError(AppError):
    def __init__(self, message: str = "Forbidden"):
        super().__init__(message, 403)


class NotFoundError(AppError):
    def __init__(self, message: str = "Not Found"):
        super().__init__(message, 404)


class ConflictError(AppError):
    def __init__(self, message: str = "Conflict"):
        super().__init__(message, 409)
