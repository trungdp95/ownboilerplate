import os

if not os.environ.get("JWT_SECRET") or not os.environ.get("JWT_REFRESH_SECRET"):
    raise RuntimeError("JWT_SECRET and JWT_REFRESH_SECRET must be set in environment variables.")

JWT_SECRET = os.environ["JWT_SECRET"]
JWT_REFRESH_SECRET = os.environ["JWT_REFRESH_SECRET"]

# PyJWT cần thời hạn theo giây (không phải chuỗi '15m' như jsonwebtoken)
JWT_EXPIRES_SECONDS = 15 * 60  # 15 phút
JWT_REFRESH_EXPIRES_SECONDS = 45 * 24 * 60 * 60  # 45 ngày

# 45 ngày tính theo ms để lưu expires_at vào DB
REFRESH_TOKEN_TTL_MS = 45 * 24 * 60 * 60 * 1000

JWT_ALGORITHM = "HS256"
