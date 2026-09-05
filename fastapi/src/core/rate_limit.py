# app/core/rate_limit.py
"""
Rate limiting dùng slowapi (dựa trên IP request) — chống brute-force login,
spam OTP, spam đăng ký. Áp dụng CHỌN LỌC ở các endpoint auth nhạy cảm, không
áp toàn cục để tránh chặn nhầm luồng nghiệp vụ bình thường (POS checkout...).

Tự tắt khi chạy pytest — test suite gọi register/login hàng chục lần trong 1
session từ cùng 1 "IP" (ASGITransport), sẽ tự dính rate limit nếu không tắt.
Check "pytest" trong sys.modules (không dùng PYTEST_CURRENT_TEST vì biến đó
chỉ có lúc CHẠY từng test, không có lúc import module ở đầu session).
"""
import os
import sys
from slowapi import Limiter
from slowapi.util import get_remote_address

_TESTING = "pytest" in sys.modules or os.environ.get("DISABLE_RATE_LIMIT") == "1"

limiter = Limiter(key_func=get_remote_address, enabled=not _TESTING)
