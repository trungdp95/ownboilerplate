"""Plan guard — policy-as-data. Mirror planGuard.js (dạng FastAPI dependency).

    from features.plans.middleware.plan_guard import plan_guard
    @router.add_api_route("/x", handler, dependencies=[Depends(plan_guard("listing", "daily"))])
    async def handler(guard=Depends(plan_guard("image.max", None))): ...

Khác nodejs: khi vượt quota chỉ raise ForbiddenError(message) — body lỗi có
`{error}` (không kèm code/limit/current như bản Express). App cắm lại nếu cần.
"""

import asyncpg
from fastapi import Depends, Request

from core.database.connection import get_db
from core.middleware.auth_deps import require_auth
from shared.helpers.errors import ForbiddenError, UnauthorizedError

from features.plans.services.plan_service import get_plan_status
from features.plans.services.usage_service import check_quota

QUOTA_GUARDS = {"listing", "phone_view", "saved_search"}
_PERIOD_TO_USAGE = {"daily": "day", "monthly": "month"}


def plan_guard(guard_key: str, period: str = "daily", count_key: str = None):
    async def _dep(
        request: Request,
        _user=Depends(require_auth),
        db: asyncpg.Connection = Depends(get_db),
    ) -> dict:
        user_id = request.state.user.get("id")
        if not user_id:
            raise UnauthorizedError("Chưa đăng nhập.")

        status = await get_plan_status(user_id, db)
        plan_code = status["plan"]["code"]
        guards = status["guards"]

        if guard_key in QUOTA_GUARDS:
            periods = ["daily", "monthly"] if period == "both" else [
                "monthly" if period == "monthly" else "daily"
            ]
            for p in periods:
                limit = guards.get(f"{guard_key}.{p}", guards.get(guard_key))
                if limit is None:
                    continue
                res = await check_quota(
                    user_id, count_key or guard_key, limit, _PERIOD_TO_USAGE.get(p, "day"), db
                )
                if not res["allowed"]:
                    raise ForbiddenError(
                        f"Bạn đã đạt giới hạn {'trong ngày' if p == 'daily' else 'trong tháng'}"
                    )
            return {"code": plan_code, "guards": guards}

        limit = guards.get(guard_key)
        if limit is False:
            raise ForbiddenError("Gói hiện tại không hỗ trợ tính năng này.")
        return {"code": plan_code, "guards": guards}

    return _dep


async def get_guard_value(user_id: int, guard_key: str, db):
    status = await get_plan_status(user_id, db)
    return status["guards"].get(guard_key)
