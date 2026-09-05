# NOTE: These functions need to be adapted to your database setup
# Replace the connection with your ORM/database client.


async def save_refresh_token(user_id, token_hash: str, expires_at) -> None:
    # await conn.execute(
    #     "INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)",
    #     user_id, token_hash, expires_at,
    # )
    raise NotImplementedError("TODO: Implement with your database client")


async def find_refresh_token(token_hash: str):
    # row = await conn.fetchrow(
    #     "SELECT id, user_id, expires_at, revoked_at FROM refresh_tokens WHERE token_hash = $1",
    #     token_hash,
    # )
    # return dict(row) if row else None
    raise NotImplementedError("TODO: Implement with your database client")


async def revoke_refresh_token(token_hash: str) -> None:
    # await conn.execute("UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = $1", token_hash)
    raise NotImplementedError("TODO: Implement with your database client")


async def revoke_all_user_refresh_tokens(user_id) -> None:
    # await conn.execute(
    #     "UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL",
    #     user_id,
    # )
    raise NotImplementedError("TODO: Implement with your database client")
