"""Smoke test (wiring) cho boilerplate FastAPI.

Chạy:  python backend/fastapi/smoke_test.py

KHÔNG cần PostgreSQL/Redis — dùng connection giả (_DummyConn). Mục tiêu: xác minh
router được mount, middleware auth/RBAC chạy đúng thứ tự, error handler + validation
hoạt động. KHÔNG kiểm tra business logic (cần DB thật + smoke test riêng).

Yêu cầu: đã `pip install -r requirements.txt` (app cần fastapi, asyncpg,
python-socketio, python-multipart, Pillow, cloudinary, ... để import được).
Thiếu deps -> thoát code 2 với hướng dẫn.
"""

import os
import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

os.environ.setdefault("JWT_SECRET", "test_secret_" + "x" * 32)
os.environ.setdefault("JWT_REFRESH_SECRET", "test_refresh_secret_" + "x" * 32)
os.environ["NODE_ENV"] = "development"

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "src"))


# ── Fake DB layer (pure python, không phụ thuộc gì) ─────────────────────────

class _DummyConn:
    async def fetchval(self, *a, **k):
        return None

    async def fetchrow(self, *a, **k):
        return None

    async def fetch(self, *a, **k):
        return []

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


async def _init_pool():
    return None


async def _close_pool():
    return None


async def _dummy_get_pool():
    return _DummyPool()


# ── Import app (cần deps) ──────────────────────────────────────────────────

try:
    import core.database.connection as _conn

    _conn.init_pool = _init_pool
    _conn.close_pool = _close_pool
    _conn.get_pool = _dummy_get_pool

    from fastapi.testclient import TestClient

    import main
except ModuleNotFoundError as e:
    print(f"✗ Thiếu dependency: {e.name}")
    print("  → chạy `pip install -r requirements.txt` trong backend/fastapi trước.")
    sys.exit(2)

# main.app = Socket.IO ASGI wrapper — forward request thường sang FastAPI, và
# phục vụ /socket.io/. Dùng nó để test được cả 2 (wrapper forward lifespan).
client = TestClient(main.app, raise_server_exceptions=False)

results = []


def check(name, resp, expect_status, expect_substr=None):
    ok = resp.status_code == expect_status and (
        expect_substr is None or expect_substr in resp.text
    )
    results.append((ok, name, resp.status_code, resp.text[:160]))


def check_in(name, resp, expect_statuses, expect_substr=None):
    ok = resp.status_code in expect_statuses and (
        expect_substr is None or expect_substr in resp.text
    )
    results.append((ok, name, resp.status_code, resp.text[:160]))


NO_TOKEN = "Chưa đăng nhập."

# ── Infra ───────────────────────────────────────────────────────────────────
check("health", client.get("/health"), 200, '"status":"ok"')
check("404", client.get("/khong-ton-tai"), 404, "Không tìm thấy endpoint.")

# ── auth ────────────────────────────────────────────────────────────────────
check("auth: me no-token", client.get("/auth/me"), 401, NO_TOKEN)
check("auth: me bad-token", client.get("/auth/me", headers={"Authorization": "Bearer abc"}), 401, "hết hạn")
check("auth: login missing-field", client.post("/auth/login", json={"identifier": "x"}), 422)
check("auth: login stub", client.post("/auth/login", json={"identifier": "a@b.c", "password": "x"}), 500)

# ── payment ─────────────────────────────────────────────────────────────────
check("payment: create no-token", client.post("/api/payments", json={}), 401, NO_TOKEN)
check("webhook: simulate no-ref", client.post("/api/webhooks/simulate-payment", json={}), 400, "Missing ref_code")
check("webhook: bad-sig", client.post(
    "/api/webhooks/payment", json={},
    headers={"x-timestamp": "1", "x-signature": "sha256=bad"},
), 401, "INVALID_SIGNATURE")

# ── profile ─────────────────────────────────────────────────────────────────
check("profile: me no-token", client.get("/users/me"), 401, NO_TOKEN)
check("profile: patch no-token", client.patch("/users/me", json={"full_name": "x"}), 401, NO_TOKEN)
check("profile: change-password no-token", client.patch("/users/me/password", json={"current_password": "a", "new_password": "b"}), 401, NO_TOKEN)
check("profile: deactivate no-token", client.request("DELETE", "/users/me", json={"password": "x"}), 401, NO_TOKEN)

# ── i18n (public, không cần DB) ─────────────────────────────────────────────
check("i18n: languages", client.get("/i18n/languages"), 200, '"supported"')
check("i18n: catalog default", client.get("/i18n/catalog"), 200, '"translations"')
check("i18n: catalog vi", client.get("/i18n/catalog/vi"), 200, '"language":"vi"')
check("i18n: user-language no-token", client.get("/i18n/user-language"), 401, NO_TOKEN)

# ── activity ───────────────────────────────────────────────────────────────
check("activity: trending (public, empty db)", client.get("/activity/trending?entity_type=post"), 200, '"trending":[]')
check("activity: stats (public, empty db)", client.get("/activity/stats/post/1"), 200, '"stats"')
check("activity: history no-token", client.get("/activity/history"), 401, NO_TOKEN)
check("activity: record bad-entity", client.post("/activity", json={"entity_type": "bogus", "entity_id": "1", "action": "view"}), 400)

# ── blocks ─────────────────────────────────────────────────────────────────
check("blocks: list no-token", client.get("/blocks"), 401, NO_TOKEN)
check("blocks: check no-token", client.get("/blocks/check/2"), 401, NO_TOKEN)
check("blocks: block no-token", client.post("/blocks/2"), 401, NO_TOKEN)

# ── audit (ADMIN) ──────────────────────────────────────────────────────────
check("audit: list no-token", client.get("/audit"), 401, NO_TOKEN)

# ── reports (body hợp lệ shape -> chỉ fail được ở auth) ─────────────────────
check("reports: create no-token", client.post(
    "/reports", json={"entity_type": "user", "entity_id": "1", "reason": "spam"}), 401, NO_TOKEN)
check("reports: list no-token (admin)", client.get("/reports"), 401, NO_TOKEN)
check("reports: get no-token", client.get("/reports/00000000-0000-1000-8000-000000000000"), 401, NO_TOKEN)

# ── ratings ────────────────────────────────────────────────────────────────
check("ratings: submit no-token", client.post(
    "/ratings", json={"subject_type": "user", "subject_id": "1", "rating": 5}), 401, NO_TOKEN)
check("ratings: list missing-params", client.get("/ratings"), 400)
check("ratings: delete no-token", client.request("DELETE", "/ratings/00000000-0000-1000-8000-000000000000"), 401, NO_TOKEN)

# ── feedback ───────────────────────────────────────────────────────────────
check("feedback: submit no-token", client.post("/feedback", json={"content": "hello world"}), 401, NO_TOKEN)
check("feedback: mine no-token", client.get("/feedback/mine"), 401, NO_TOKEN)
check("feedback: list no-token (admin)", client.get("/feedback"), 401, NO_TOKEN)

# ── notifications / devices ────────────────────────────────────────────────
check("notif: list no-token", client.get("/notifications"), 401, NO_TOKEN)
check("notif: unread no-token", client.get("/notifications/unread-count"), 401, NO_TOKEN)
check("notif: read-all no-token", client.post("/notifications/read-all"), 401, NO_TOKEN)
check("devices: register no-token", client.post("/devices", json={"token": "x"}), 401, NO_TOKEN)
check("devices: list no-token", client.get("/devices"), 401, NO_TOKEN)

# ── messages ───────────────────────────────────────────────────────────────
check("messages: conversations no-token", client.get("/messages/conversations"), 401, NO_TOKEN)
check("messages: thread no-token", client.get("/messages/2"), 401, NO_TOKEN)
check("messages: send no-token", client.post("/messages/2", json={"content": "hi"}), 401, NO_TOKEN)
check("messages: bulk-delete no-token", client.request("DELETE", "/messages/bulk", json={"ids": []}), 401, NO_TOKEN)

# ── plans ──────────────────────────────────────────────────────────────────
check("plans: list (public, empty db)", client.get("/plans"), 200, '"plans"')
check("plans: status no-token", client.get("/plans/status"), 401, NO_TOKEN)
check("plans: upgrade no-token", client.post("/plans/upgrade", json={"plan_code": "basic"}), 401, NO_TOKEN)
check("plans: admin/requests no-token", client.get("/plans/admin/requests"), 401, NO_TOKEN)

# ── upload ─────────────────────────────────────────────────────────────────
check("upload: status no-token", client.get("/upload/status/abc"), 401, NO_TOKEN)
check("upload: attach no-token", client.post("/upload/attach", json={}), 401, NO_TOKEN)
check("upload: discard no-token", client.post("/upload/discard", json={}), 401, NO_TOKEN)
check_in("upload: images no-token", client.post("/upload/images"), {401, 422})

# ── socket.io mount ────────────────────────────────────────────────────────
r = client.get("/socket.io/?EIO=4&transport=polling")
results.append((r.status_code != 404, "socket.io: mounted", r.status_code, r.text[:80]))

# ── Kết quả ────────────────────────────────────────────────────────────────
for ok, name, status, body in results:
    print(("PASS" if ok else "FAIL"), name, "->", status, "|", body)

fails = [r for r in results if not r[0]]
print()
print(f"TOTAL: {len(results)}  FAILED: {len(fails)}")
sys.exit(1 if fails else 0)
