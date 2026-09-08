# One-to-one messages

Generic private messaging with PostgreSQL persistence and Socket.io delivery.

## REST API

- `GET /messages/conversations?page=1&limit=20`
- `GET /messages/:userId?page=1&limit=50` — also marks incoming messages read
- `POST /messages/:userId` — body `{ "content": "Hello" }`
- `DELETE /messages/:messageId` — sender-only deletion
- `DELETE /messages/bulk` — body `{ "ids": ["uuid"] }`, maximum 100

All endpoints require a bearer token. Reading does not create an empty
conversation; the row is created atomically on first send.

Socket events emitted by the server are `message:new`, `message:sent`,
`messages:read` and `messages:deleted`. Clients use `message:typing` for typing
state. Messages are persisted through REST so retries and authorization have one
code path. Notification failure does not roll back a stored message.

A future blocks/privacy module should check its policy inside `sendMessage`
immediately before `createMessage`.
