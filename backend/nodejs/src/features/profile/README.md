# Profile/account backend

Generic account management without agent, property, reputation, agency or wallet dependencies.

## Endpoints

- `GET /users/me` — private profile
- `PATCH /users/me` — `full_name`, `bio`, `phone`, `avatar_url`, `extra`
- `PATCH /users/me/password` — verifies current password and revokes all sessions
- `PATCH /users/me/email` — verifies password, changes email, requires re-verification and revokes sessions
- `DELETE /users/me` — password-confirmed soft deletion and session revocation
- `GET /users/:id-or-slug` — public-safe profile

Avatar files are uploaded through `/upload/images`; pass the completed `result_url` to `PATCH /users/me`. Email delivery is intentionally an integration point. For local development only, the email-change response includes its verification token.
