"""RBAC — role-based access control dựa trên claim `role` trong JWT.

Mirror của backend/nodejs/src/core/middleware/rbac.js.

    from core.middleware.rbac import require_role
    router.add_api_route("/admin/x", handler, dependencies=[Depends(require_role("ADMIN"))])

Hoặc lấy luôn payload user:
    async def handler(user=Depends(require_role("ADMIN", "MODERATOR"))): ...
"""

from fastapi import Depends, HTTPException

from core.middleware.auth_deps import require_auth

ROLE_ADMIN = "ADMIN"


def require_role(*roles: str):
    allowed = {r.upper() for r in roles}

    async def _dep(user: dict = Depends(require_auth)) -> dict:
        if str(user.get("role") or "").upper() not in allowed:
            raise HTTPException(status_code=403, detail="Không đủ quyền.")
        return user

    return _dep


require_admin_role = require_role(ROLE_ADMIN)
