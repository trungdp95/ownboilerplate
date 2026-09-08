"""
Login log model — track user login activities and statistics
"""

from datetime import datetime, timedelta
from typing import List, Dict, Optional
from fastapi import Request


def _get_client_ip(request: Request) -> str:
    """Extract client IP from request"""
    # Check X-Forwarded-For header first (for proxied requests)
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _get_user_agent(request: Request) -> str:
    """Extract user agent from request (login_logs.user_agent is VARCHAR(255))"""
    return request.headers.get("user-agent", "unknown")[:255]


async def record_login(user_id, request: Request, method: str = "password", db=None) -> None:
    """Record user login activity"""
    if not db:
        return  # Skip if no db provided

    ip = _get_client_ip(request)
    ua = _get_user_agent(request)

    await db.execute(
        """
        INSERT INTO login_logs (user_id, ip, user_agent, method)
        VALUES ($1, $2, $3, $4)
        """,
        user_id,
        ip,
        ua,
        method,
    )


async def get_login_frequency(period_days: int = 30, limit: int = 20, db=None) -> List[Dict]:
    """Get most active users by login count in period"""
    if not db:
        return []

    rows = await db.fetch(
        """
        SELECT up.full_name, up.avatar_url, ll.user_id,
               COUNT(*)::int AS login_count,
               MAX(ll.created_at) AS last_login
        FROM login_logs ll
        JOIN user_profiles up ON up.user_id = ll.user_id
        WHERE ll.created_at >= now() - make_interval(days => $1)
        GROUP BY ll.user_id, up.full_name, up.avatar_url
        ORDER BY login_count DESC
        LIMIT $2
        """,
        period_days,
        limit,
    )
    return [dict(r) for r in rows]


async def get_login_chart(period_days: int = 30, db=None) -> List[Dict]:
    """Get login count per day for chart"""
    if not db:
        return []

    rows = await db.fetch(
        """
        SELECT d::date AS day, COALESCE(v.c, 0) AS count
        FROM generate_series(
          CURRENT_DATE - $1::int + 1,
          CURRENT_DATE,
          '1 day'::interval
        ) d
        LEFT JOIN (
          SELECT created_at::date AS day, COUNT(*)::int AS c
          FROM login_logs
          WHERE created_at >= CURRENT_DATE - $1::int + 1
          GROUP BY day
        ) v ON v.day = d::date
        ORDER BY d
        """,
        period_days,
    )
    return [dict(r) for r in rows]


async def get_new_users_chart(period_days: int = 30, db=None) -> List[Dict]:
    """Get new user registration count per day for chart"""
    if not db:
        return []

    rows = await db.fetch(
        """
        SELECT d::date AS day, COALESCE(v.c, 0) AS count
        FROM generate_series(
          CURRENT_DATE - $1::int + 1,
          CURRENT_DATE,
          '1 day'::interval
        ) d
        LEFT JOIN (
          SELECT u.created_at::date AS day, COUNT(*)::int AS c
          FROM users u
          WHERE u.created_at >= CURRENT_DATE - $1::int + 1
          GROUP BY day
        ) v ON v.day = d::date
        ORDER BY d
        """,
        period_days,
    )
    return [dict(r) for r in rows]


async def get_new_users_stats(db=None) -> Optional[Dict]:
    """Get new user statistics for today/week/month"""
    if not db:
        return None

    row = await db.fetchrow(
        """
        SELECT
          COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE)::int AS today,
          COUNT(*) FILTER (WHERE created_at >= date_trunc('week', CURRENT_DATE))::int AS this_week,
          COUNT(*) FILTER (WHERE created_at >= date_trunc('month', CURRENT_DATE))::int AS this_month,
          COUNT(*)::int AS total
        FROM users
        """
    )
    return dict(row) if row else None
