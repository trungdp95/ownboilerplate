"""Plan model — DB ops thuần (asyncpg). Tách từ planService.js."""

from typing import Dict, List, Optional


async def fetch_plan_state(user_id: int, db) -> Optional[Dict]:
    row = await db.fetchrow(
        "SELECT plan_code, expires_at FROM user_plan_state WHERE user_id = $1", user_id
    )
    return dict(row) if row else None


async def fetch_active_plans(db) -> List[Dict]:
    rows = await db.fetch(
        """
        SELECT code, name, description, price_per_day, features, sort_order
        FROM plans WHERE is_active = TRUE ORDER BY sort_order, price_per_day
        """
    )
    return [dict(r) for r in rows]


async def find_plan_id(code: str, db) -> Optional[str]:
    row = await db.fetchrow("SELECT id FROM plans WHERE code = $1", code)
    return row["id"] if row else None


async def upsert_plan_row(plan: Dict, db) -> str:
    import json

    row = await db.fetchrow(
        """
        INSERT INTO plans (code, name, description, price_per_day, features, sort_order)
        VALUES ($1, $2, $3, $4, $5::jsonb, $6)
        ON CONFLICT (code) DO UPDATE SET updated_at = now()
        RETURNING id
        """,
        plan["code"],
        plan["name"],
        plan["description"],
        plan["price_per_day"],
        json.dumps(plan.get("guards", {})),
        plan["sort_order"],
    )
    return row["id"]


async def ref_code_exists(ref_code: str, db) -> bool:
    row = await db.fetchrow("SELECT 1 FROM plan_upgrade_requests WHERE ref_code = $1", ref_code)
    return row is not None


async def insert_upgrade_request(
    user_id: int, plan_code: str, days: int, amount: int, ref_code: str, expires_at, created_by: int, db
) -> Dict:
    row = await db.fetchrow(
        """
        INSERT INTO plan_upgrade_requests
          (user_id, plan_code, days, amount, original_amount, discount_amount,
           ref_code, status, expires_at, created_by)
        VALUES ($1, $2, $3, $4, NULL, NULL, $5, 'pending', $6, $7)
        RETURNING *
        """,
        user_id,
        plan_code,
        days,
        amount,
        ref_code,
        expires_at,
        created_by,
    )
    return dict(row)


async def get_upgrade_request(request_id: str, user_id: int, db) -> Optional[Dict]:
    row = await db.fetchrow(
        """
        SELECT id, plan_code, days, amount, ref_code, status, paid_at, expires_at
        FROM plan_upgrade_requests WHERE id = $1 AND user_id = $2
        """,
        request_id,
        user_id,
    )
    return dict(row) if row else None


async def get_upgrade_request_by_ref(ref_code: str, user_id: int, db) -> Optional[Dict]:
    row = await db.fetchrow(
        """
        SELECT id, plan_code, days, amount, ref_code, status, paid_at, expires_at
        FROM plan_upgrade_requests WHERE ref_code = $1 AND user_id = $2
        """,
        ref_code,
        user_id,
    )
    return dict(row) if row else None


async def list_upgrade_requests(db) -> List[Dict]:
    rows = await db.fetch(
        """
        SELECT r.*, u.email
        FROM plan_upgrade_requests r
        LEFT JOIN users u ON u.id = r.user_id
        ORDER BY r.created_at DESC
        LIMIT 200
        """
    )
    return [dict(r) for r in rows]


async def mark_request_paid(ref_code: str, sepay_transaction_id, db) -> Optional[Dict]:
    row = await db.fetchrow(
        """
        UPDATE plan_upgrade_requests
        SET status = 'paid', paid_at = now(), sepay_transaction_id = $2
        WHERE ref_code = $1 AND status = 'pending' AND expires_at > now()
        RETURNING id, user_id, plan_code, days, amount
        """,
        ref_code,
        sepay_transaction_id,
    )
    return dict(row) if row else None


async def request_status(ref_code: str, db) -> Optional[str]:
    row = await db.fetchrow(
        "SELECT status FROM plan_upgrade_requests WHERE ref_code = $1", ref_code
    )
    return row["status"] if row else None


async def lock_plan_state(user_id: int, db) -> Optional[Dict]:
    row = await db.fetchrow(
        "SELECT plan_code, expires_at FROM user_plan_state WHERE user_id = $1 FOR UPDATE",
        user_id,
    )
    return dict(row) if row else None


async def insert_subscription(
    user_id: int, plan_id: str, starts_at, ends_at, price_paid: int,
    payment_method: str, payment_ref, note, created_by: int, db
) -> None:
    await db.execute(
        """
        INSERT INTO user_subscriptions
          (user_id, plan_id, status, starts_at, ends_at, price_paid,
           payment_method, payment_ref, note, created_by)
        VALUES ($1, $2, 'active', $3, $4, $5, $6, $7, $8, $9)
        """,
        user_id,
        plan_id,
        starts_at,
        ends_at,
        price_paid,
        payment_method,
        payment_ref,
        note,
        created_by,
    )


async def upsert_plan_state(user_id: int, plan_code: str, expires_at, db) -> None:
    await db.execute(
        """
        INSERT INTO user_plan_state (user_id, plan_code, expires_at, updated_at)
        VALUES ($1, $2, $3, now())
        ON CONFLICT (user_id) DO UPDATE SET
          plan_code = EXCLUDED.plan_code,
          expires_at = EXCLUDED.expires_at,
          updated_at = now()
        """,
        user_id,
        plan_code,
        expires_at,
    )


async def expire_overdue(db) -> int:
    rows = await db.fetch(
        """
        UPDATE user_plan_state SET plan_code = 'free', expires_at = NULL, updated_at = now()
        WHERE plan_code <> 'free' AND expires_at IS NOT NULL AND expires_at <= now()
        RETURNING user_id
        """
    )
    return len(rows)
