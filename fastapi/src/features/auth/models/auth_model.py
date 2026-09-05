# NOTE: These functions need to be adapted to your database setup
# Replace the connection (asyncpg) with your ORM/database client.
# asyncpg dùng cú pháp placeholder $1/$2 giống node-postgres nên SQL trong
# comment dùng nguyên được.

# async def find_user_by_email(email: str):
#     conn = await get_db_connection()
#     row = await conn.fetchrow("SELECT id, is_virtual FROM users WHERE email = $1", email)
#     return dict(row) if row else None


async def find_user_by_email(email: str):
    # conn = await get_db_connection()
    # row = await conn.fetchrow("SELECT id, is_virtual FROM users WHERE email = $1", email)
    # return dict(row) if row else None
    raise NotImplementedError("TODO: Implement with your database client")


async def find_user_by_username(username: str):
    # conn = await get_db_connection()
    # row = await conn.fetchrow("SELECT id, is_virtual FROM users WHERE username = $1", username)
    # return dict(row) if row else None
    raise NotImplementedError("TODO: Implement with your database client")


async def find_user_by_phone(phone):
    # conn = await get_db_connection()
    # row = await conn.fetchrow("SELECT id, is_virtual FROM users WHERE phone = $1", phone)
    # return dict(row) if row else None
    raise NotImplementedError("TODO: Implement with your database client")


async def find_real_user_by_email(email: str):
    # row = await conn.fetchrow("SELECT id FROM users WHERE email = $1 AND is_virtual = false", email)
    # return dict(row) if row else None
    raise NotImplementedError("TODO: Implement with your database client")


async def find_real_user_by_phone(phone):
    # row = await conn.fetchrow("SELECT id FROM users WHERE phone = $1 AND is_virtual = false", phone)
    # return dict(row) if row else None
    raise NotImplementedError("TODO: Implement with your database client")


async def find_real_user_by_username(username: str):
    # row = await conn.fetchrow("SELECT id FROM users WHERE username = $1 AND is_virtual = false", username)
    # return dict(row) if row else None
    raise NotImplementedError("TODO: Implement with your database client")


async def create_user_with_verification(data: dict):
    """Tạo user + token xác nhận email. Trả về (user_dict, verify_token)."""
    # Implement user creation with email verification token
    raise NotImplementedError("TODO: Implement with your database client")


async def find_user_for_login(identifier: str):
    # BASE = """
    #   SELECT u.id, u.email, u.role, u.username, u.status, u.password_hash,
    #          p.full_name, p.phone, p.avatar_url
    #   FROM users u
    #   LEFT JOIN user_profiles p ON p.user_id = u.id
    #   WHERE u.deleted_at IS NULL AND
    # """
    # if "@" in identifier:
    #     row = await conn.fetchrow(BASE + "u.email = $1", identifier)
    # elif digits := identifier.replace(/\D/g, ""):  # noqa: E275
    #     row = await conn.fetchrow(BASE + "u.phone = $1", int(digits))
    # else:
    #     row = await conn.fetchrow(BASE + "u.username = $1", identifier)
    # return dict(row) if row else None
    raise NotImplementedError("TODO: Implement with your database client")


async def is_email_verified(user_id) -> bool:
    # row = await conn.fetchrow("SELECT email_verified FROM users WHERE id = $1", user_id)
    # return bool(row and row["email_verified"])
    raise NotImplementedError("TODO: Implement with your database client")


async def touch_user_updated_at(user_id) -> None:
    # await conn.execute("UPDATE users SET updated_at = now() WHERE id = $1", user_id)
    raise NotImplementedError("TODO: Implement with your database client")


async def find_google_login_user(email: str, picture):
    raise NotImplementedError("TODO: Implement with your database client")


async def create_google_user(data: dict):
    raise NotImplementedError("TODO: Implement with your database client")


async def create_password_reset_otp(user_id, otp: str) -> None:
    # await conn.execute("DELETE FROM password_reset_tokens WHERE user_id = $1 AND used_at IS NULL", user_id)
    # await conn.execute(
    #     "INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES ($1, $2, now() + interval '15 minutes')",
    #     user_id, otp,
    # )
    raise NotImplementedError("TODO: Implement with your database client")


async def find_valid_otp(email: str, otp: str):
    # row = await conn.fetchrow(
    #     """
    #     SELECT prt.id, prt.user_id
    #     FROM password_reset_tokens prt
    #     JOIN users u ON u.id = prt.user_id
    #     WHERE u.email = $1 AND prt.token = $2 AND prt.used_at IS NULL AND prt.expires_at > now()
    #     """,
    #     email, otp,
    # )
    # return dict(row) if row else None
    raise NotImplementedError("TODO: Implement with your database client")


async def update_password(user_id, new_password_hash: str) -> None:
    # await conn.execute(
    #     "UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2",
    #     new_password_hash, user_id,
    # )
    raise NotImplementedError("TODO: Implement with your database client")


async def mark_otp_used(token_id) -> None:
    # await conn.execute("UPDATE password_reset_tokens SET used_at = now() WHERE id = $1", token_id)
    raise NotImplementedError("TODO: Implement with your database client")


async def find_valid_email_token(token: str):
    # row = await conn.fetchrow(
    #     "SELECT user_id FROM email_verification_tokens WHERE token = $1 AND expires_at > now()",
    #     token,
    # )
    # return dict(row) if row else None
    raise NotImplementedError("TODO: Implement with your database client")


async def mark_email_verified(user_id, token: str) -> None:
    # await conn.execute("UPDATE users SET email_verified = true, email_verified_at = now() WHERE id = $1", user_id)
    # await conn.execute("DELETE FROM email_verification_tokens WHERE token = $1", token)
    raise NotImplementedError("TODO: Implement with your database client")


async def find_user_for_resend(email: str):
    # row = await conn.fetchrow(
    #     "SELECT u.id, u.email_verified, p.full_name FROM users u LEFT JOIN user_profiles p ON p.user_id = u.id WHERE u.email = $1 AND u.deleted_at IS NULL",
    #     email,
    # )
    # return dict(row) if row else None
    raise NotImplementedError("TODO: Implement with your database client")


async def replace_verification_token(user_id) -> str:
    # await conn.execute("DELETE FROM email_verification_tokens WHERE user_id = $1", user_id)
    # token = generate_verification_token()
    # await conn.execute(
    #     "INSERT INTO email_verification_tokens (user_id, token, expires_at) VALUES ($1, $2, now() + interval '24 hours')",
    #     user_id, token,
    # )
    # return token
    raise NotImplementedError("TODO: Implement with your database client")


async def fetch_current_user(user_id):
    # row = await conn.fetchrow(
    #     """
    #     SELECT u.id, u.email, u.role, u.username, u.status, u.email_verified, u.created_at,
    #            p.full_name, p.phone, p.avatar_url, p.bio, p.reputation_score, p.is_verified
    #     FROM users u
    #     LEFT JOIN user_profiles p ON p.user_id = u.id
    #     WHERE u.id = $1 AND u.deleted_at IS NULL
    #     """,
    #     user_id,
    # )
    # return dict(row) if row else None
    raise NotImplementedError("TODO: Implement with your database client")


# ── Refresh tokens ────────────────────────────────────────────────────────────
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
