"""Usage counting theo guard (daily/monthly), atomic. Mirror usageService.js.

Mọi guard dùng chung service này — không viết query count rời ở nơi khác.
"""

from datetime import datetime, timezone
from typing import Optional


def period_key(period: str = "day", date: Optional[datetime] = None) -> str:
    d = date or datetime.now(timezone.utc)
    if period == "month":
        return f"{d.year:04d}-{d.month:02d}"
    return f"{d.year:04d}-{d.month:02d}-{d.day:02d}"


async def increment_usage(user_id: int, guard_key: str, period: str, db, now: Optional[datetime] = None) -> int:
    key = period_key(period, now)
    row = await db.fetchrow(
        """
        INSERT INTO plan_usage (user_id, guard_key, period, period_key, count)
        VALUES ($1, $2, $3, $4, 1)
        ON CONFLICT (user_id, guard_key, period, period_key)
        DO UPDATE SET count = plan_usage.count + 1, updated_at = now()
        RETURNING count
        """,
        user_id,
        guard_key,
        period,
        key,
    )
    return row["count"]


async def get_usage(user_id: int, guard_key: str, period: str, db, now: Optional[datetime] = None) -> int:
    key = period_key(period, now)
    row = await db.fetchrow(
        """
        SELECT count FROM plan_usage
        WHERE user_id = $1 AND guard_key = $2 AND period = $3 AND period_key = $4
        """,
        user_id,
        guard_key,
        period,
        key,
    )
    return row["count"] if row else 0


async def check_quota(user_id: int, guard_key: str, limit, period: str, db, now: Optional[datetime] = None) -> dict:
    current = await get_usage(user_id, guard_key, period, db, now)
    if limit is None:
        return {"allowed": True, "current": current, "limit": None, "remaining": float("inf")}
    allowed = current < limit
    return {"allowed": allowed, "current": current, "limit": limit, "remaining": max(0, limit - current)}
