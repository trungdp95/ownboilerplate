from fastapi import APIRouter, Depends

from core.middleware.auth_deps import require_auth
from features.auth.controllers.auth_controller import (
    complete_google_signup,
    forgot_password,
    get_me,
    google_auth,
    google_auth_code,
    login,
    logout,
    logout_all,
    refresh_access_token,
    register,
    resend_verification,
    reset_password,
    verify_email,
)

router = APIRouter(prefix="/auth", tags=["auth"])

# Public routes (rate limit được gắn bằng decorator ở controller)
router.add_api_route("/login", login, methods=["POST"])
router.add_api_route("/register", register, methods=["POST"])
router.add_api_route("/verify-email", verify_email, methods=["POST"])
router.add_api_route("/forgot-password", forgot_password, methods=["POST"])
router.add_api_route("/reset-password", reset_password, methods=["POST"])
router.add_api_route("/resend-verification", resend_verification, methods=["POST"])
router.add_api_route("/google", google_auth, methods=["POST"])
router.add_api_route("/google/complete-signup", complete_google_signup, methods=["POST"])
router.add_api_route("/google/code", google_auth_code, methods=["POST"])
router.add_api_route("/refresh", refresh_access_token, methods=["POST"])

# Protected routes
router.add_api_route("/logout", logout, methods=["POST"], dependencies=[Depends(require_auth)])
router.add_api_route("/logout-all", logout_all, methods=["POST"], dependencies=[Depends(require_auth)])
router.add_api_route("/me", get_me, methods=["GET"], dependencies=[Depends(require_auth)])
