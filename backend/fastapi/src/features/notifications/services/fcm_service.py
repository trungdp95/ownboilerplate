"""FCM push — mirror fcmService.js (generic).

firebase-admin là **optional dependency**. Nếu chưa cài hoặc chưa set
FIREBASE_SERVICE_ACCOUNT thì mọi hàm ở đây no-op (giống nodejs khi FCM chưa init).

Khác nodejs: PUSH_TYPE_TITLES generic — không nhúng chuỗi domain. App tự map
type -> title/body qua config nếu cần.
"""

import json
import os
from typing import Dict, List

_messaging = None
_initialized = False


def _init():
    global _messaging, _initialized
    if _initialized:
        return
    _initialized = True
    sa = os.environ.get("FIREBASE_SERVICE_ACCOUNT")
    if not sa:
        print("⚠️  FCM: FIREBASE_SERVICE_ACCOUNT not set — push notifications disabled")
        return
    try:
        import firebase_admin
        from firebase_admin import credentials, messaging

        if not firebase_admin._apps:
            firebase_admin.initialize_app(credentials.Certificate(json.loads(sa)))
        _messaging = messaging
        print("✅ FCM initialized")
    except Exception as err:  # noqa: BLE001
        print(f"FCM init error: {err}")


_init()


PUSH_TYPE_TITLES: Dict[str, str] = {
    "message": "Tin nhắn mới",
    "follow": "Người theo dõi mới",
    "comment": "Bình luận mới",
    "like": "Lượt thích mới",
    "rating": "Đánh giá mới",
    "report": "Cập nhật báo cáo",
}


def build_push_payload(type_: str, actor_name: str, extra: dict = None) -> dict:
    extra = extra or {}
    title = PUSH_TYPE_TITLES.get(type_, "Thông báo mới")
    body = extra.get("body") or (f"{actor_name}" if actor_name else "")
    return {"title": title, "body": body}


def _dedup_web_tokens_by_user(rows: List[Dict]) -> List[Dict]:
    latest_web: Dict[int, Dict] = {}
    others: List[Dict] = []
    for row in rows:
        if row["platform"] != "web":
            others.append(row)
            continue
        prev = latest_web.get(row["user_id"])
        if not prev or row["updated_at"] > prev["updated_at"]:
            latest_web[row["user_id"]] = row
    return others + list(latest_web.values())


def _build_message(token: str, payload: dict, platform: str):
    title = payload.get("title", "")
    body = payload.get("body", "")
    data = {k: str(v) for k, v in (payload.get("data") or {}).items()}
    if platform == "web":
        return _messaging.Message(token=token, data={**data, "title": title, "body": body})
    return _messaging.Message(
        token=token,
        notification=_messaging.Notification(title=title, body=body),
        data=data,
        android=_messaging.AndroidConfig(priority="high"),
    )


async def _send_to_token_rows(rows: List[Dict], payload: dict, db) -> None:
    from features.notifications.models.device_token_model import delete_dead_tokens

    if not _messaging or not rows:
        return
    dead: List[str] = []
    for row in rows:
        try:
            _messaging.send(_build_message(row["token"], payload, row["platform"]))
        except Exception as err:  # noqa: BLE001
            code = getattr(err, "code", "")
            if code in ("registration-token-not-registered", "invalid-registration-token"):
                dead.append(row["token"])
            else:
                print(f"FCM send error: {err}")
    if dead:
        await delete_dead_tokens(dead, db)


async def send_push_to_user(user_id: int, payload: dict, db) -> None:
    if not _messaging:
        return
    from features.notifications.models.device_token_model import find_tokens_by_user

    rows = await find_tokens_by_user(user_id, db)
    await _send_to_token_rows(_dedup_web_tokens_by_user(rows), payload, db)


async def send_push_to_admins(payload: dict, db) -> None:
    if not _messaging:
        return
    from features.notifications.models.device_token_model import find_admin_tokens

    rows = await find_admin_tokens(db)
    await _send_to_token_rows(_dedup_web_tokens_by_user(rows), payload, db)
