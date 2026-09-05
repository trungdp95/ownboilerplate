from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)

# 10 lần / 15 phút / IP
login_limiter = limiter.limit(
    "10/15 minutes",
    error_message="Quá nhiều lần đăng nhập thất bại. Vui lòng thử lại sau 15 phút.",
)

# Forgot password & resend verification: 5 lần / 15 phút / IP (chống spam email)
email_limiter = limiter.limit(
    "5/15 minutes",
    error_message="Quá nhiều yêu cầu. Vui lòng thử lại sau 15 phút.",
)

# Reset password (brute-force OTP): 5 lần / 15 phút / IP
otp_limiter = limiter.limit(
    "5/15 minutes",
    error_message="Quá nhiều lần nhập sai mã OTP. Vui lòng yêu cầu mã mới sau 15 phút.",
)
