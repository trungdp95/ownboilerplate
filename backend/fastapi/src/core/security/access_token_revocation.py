"""Persisted JTI deny-list used by authentication infrastructure.

The access-token blacklist belongs to core session security rather than the
auth feature: authentication dependencies need it for every protected route,
while auth flows use it only to revoke a token at logout.
"""


async def revoke_access_token(user_id, jti: str, expires_at, db) -> None:
    """Persist a revoked token and prune expired short-lived entries."""
    if not db:
        return

    await db.execute(
        "DELETE FROM revoked_access_tokens WHERE expires_at < (now() AT TIME ZONE 'UTC')"
    )
    await db.execute(
        """
        INSERT INTO revoked_access_tokens (user_id, jti, expires_at)
        VALUES ($1, $2, $3)
        ON CONFLICT (jti) DO NOTHING
        """,
        user_id,
        jti,
        expires_at,
    )


async def is_access_token_revoked(jti: str, db) -> bool:
    """Return whether a non-expired JTI is in the deny-list."""
    if not db:
        return False

    row = await db.fetchrow(
        "SELECT 1 FROM revoked_access_tokens WHERE jti = $1 AND expires_at > (now() AT TIME ZONE 'UTC')",
        jti,
    )
    return row is not None
