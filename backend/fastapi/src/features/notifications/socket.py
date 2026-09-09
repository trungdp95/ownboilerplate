"""Feature socket events cho notifications — mirror notifications/socket.js.

messages:enter/leave: client báo đang mở tab "messages" → dùng để bỏ qua FCM
push khi tin nhắn mới tới lúc người nhận đã thấy ngay qua socket real-time
(xem create_notification trong notification_service.py).

python-socketio đăng ký handler theo tên event (global), nên ta đăng ký 1 lần
ở import-time và tra uid theo sid qua server.uid_of().
"""

from core.socket.server import sio, uid_of
from core.socket.presence import mark_off_messages_tab, mark_on_messages_tab


@sio.on("messages:enter")
async def _messages_enter(sid):
    uid = uid_of(sid)
    if uid:
        mark_on_messages_tab(uid, sid)


@sio.on("messages:leave")
async def _messages_leave(sid):
    uid = uid_of(sid)
    if uid:
        mark_off_messages_tab(uid, sid)
