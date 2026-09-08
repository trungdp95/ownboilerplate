"""
Access token model — handle access token revocation (JTI blacklist)
"""


async def revoke_access_token(user_id, jti: str, expires_at, db) -> None:
    """
    Add jti to revocation blacklist (immediate logout).
    Clean up expired entries automatically (access tokens live ~15 min, so table stays small).
    """
    if not db:
        return

    # Clean up expired entries first. expires_at is stored as naive UTC (see
    # auth model _utcnow), so compare against UTC wall time, not session-local now().
    await db.execute("DELETE FROM revoked_access_tokens WHERE expires_at < (now() AT TIME ZONE 'UTC')")

    # Insert revoked token (skip duplicate)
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
    """Check if a jti is revoked and not yet expired"""
    if not db:
        return False

    row = await db.fetchrow(
        "SELECT 1 FROM revoked_access_tokens WHERE jti = $1 AND expires_at > (now() AT TIME ZONE 'UTC')",
        jti,
    )
    return row is not None
