# NOTE: These functions need to be adapted to your database setup
# Replace the connection with your ORM/database client.


async def revoke_access_token(user_id, jti: str, expires_at) -> None:
    """Ghi jti vào blacklist để access token ngừng hoạt động ngay lập tức."""
    # Dọn dẹp các dòng đã hết hạn — access token chỉ sống 15 phút nên bảng
    # không bao giờ to; làm ngay trên mỗi lần insert, không cần cron job.
    # await conn.execute("DELETE FROM revoked_access_tokens WHERE expires_at < now()")
    # await conn.execute(
    #     """
    #     INSERT INTO revoked_access_tokens (user_id, jti, expires_at)
    #     VALUES ($1, $2, $3)
    #     ON CONFLICT (jti) DO NOTHING
    #     """,
    #     user_id, jti, expires_at,
    # )
    raise NotImplementedError("TODO: Implement with your database client")


async def is_access_token_revoked(jti: str) -> bool:
    """Kiểm tra một jti có nằm trong blacklist (và chưa hết hạn) hay không."""
    # row = await conn.fetchrow(
    #     "SELECT 1 FROM revoked_access_tokens WHERE jti = $1 AND expires_at > now()",
    #     jti,
    # )
    # return row is not None
    raise NotImplementedError("TODO: Implement with your database client")
