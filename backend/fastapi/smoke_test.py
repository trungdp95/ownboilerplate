"""Smoke test cho boilerplate FastAPI.

Chạy:  python boilerplate/fastapi/smoke_test.py
Không cần DB — các model đang là stub (NotImplementedError) nên các endpoint
auth trả 500 với body JSON, đủ để kiểm tra wiring router/middleware/error handler.
"""

import os
import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

os.environ["JWT_SECRET"] = "test_secret_" + "x" * 32
os.environ["JWT_REFRESH_SECRET"] = "test_refresh_secret_" + "x" * 32
os.environ["NODE_ENV"] = "development"

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "src"))

from core.database.connection import close_pool, init_pool  # noqa: E402


async def _init_pool():
    print("(stub) init_pool")
    return None


async def _close_pool():
    print("(stub) close_pool")


class _DummyConn:
    async def fetchval(self, *a, **k):
        return None

    async def fetchrow(self, *a, **k):
        return None

    async def execute(self, *a, **k):
        return "UPDATE 0"

    def transaction(self):
        from contextlib import asynccontextmanager

        @asynccontextmanager
        async def _tx():
            yield _DummyConn()

        return _tx()


class _DummyPool:
    def acquire(self):
        from contextlib import asynccontextmanager

        @asynccontextmanager
        async def _acq():
            yield _DummyConn()

        return _acq()


async def _dummy_get_pool():
    return _DummyPool()


from core import database  # noqa: E402

database.connection.init_pool = _init_pool
database.connection.close_pool = _close_pool
database.connection.get_pool = _dummy_get_pool

from fastapi.testclient import TestClient  # noqa: E402

import main  # noqa: E402

# raise_server_exceptions=False: với Starlette 1.x, catch-all Exception handler
# (ServerErrorMiddleware) vẫn re-raise nên body của response 500 sẽ rỗng trong
# TestClient — chỉ assert status cho các case đó.
# main.app giờ là Socket.IO ASGI wrapper — TestClient dùng FastAPI app gốc.
client = TestClient(getattr(main, "fastapi_app", main.app), raise_server_exceptions=False)

results = []


def check(name, resp, expect_status, expect_substr=None):
    ok = resp.status_code == expect_status and (
        expect_substr is None or expect_substr in resp.text
    )
    results.append((ok, name, resp.status_code, resp.text[:160]))


check("health", client.get("/health"), 200, '"status":"ok"')
check("404", client.get("/khong-ton-tai"), 404, "Không tìm thấy endpoint.")
check("me-no-token", client.get("/auth/me"), 401, "Chưa đăng nhập.")
check("me-bad-token", client.get("/auth/me", headers={"Authorization": "Bearer abc"}), 401, "hết hạn")
check("payments-no-token", client.post("/api/payments", json={}), 401, "Chưa đăng nhập.")
check("login-missing-field", client.post("/auth/login", json={"identifier": "x"}), 422, "Dữ liệu không hợp lệ.")
check("simulate-no-ref", client.post("/api/webhooks/simulate-payment", json={}), 400, "Missing ref_code")
check("webhook-bad-sig", client.post(
    "/api/webhooks/payment",
    json={},
    headers={"x-timestamp": "1", "x-signature": "sha256=bad"},
), 401, "INVALID_SIGNATURE")
check("login-stub-500", client.post("/auth/login", json={"identifier": "a@b.c", "password": "x"}), 500)

for ok, name, status, body in results:
    print(("PASS" if ok else "FAIL"), name, "->", status, "|", body)

fails = [r for r in results if not r[0]]
print()
print(f"TOTAL: {len(results)}  FAILED: {len(fails)}")
sys.exit(1 if fails else 0)
