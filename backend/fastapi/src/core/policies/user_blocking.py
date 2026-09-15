"""Cross-feature user-interaction blocking policy."""


async def is_user_interaction_blocked(a_id, b_id, db) -> bool:
    if not a_id or not b_id or int(a_id) == int(b_id):
        return False
    try:
        row = await db.fetchrow(
            """SELECT 1 FROM user_blocks
               WHERE (blocker_id = $1 AND blocked_id = $2)
                  OR (blocker_id = $2 AND blocked_id = $1)
               LIMIT 1""",
            int(a_id), int(b_id),
        )
        return row is not None
    except Exception as err:  # noqa: BLE001
        print(f"[blocking] interaction check failed: {err}")
        return False
