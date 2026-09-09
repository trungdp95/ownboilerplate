"""Profile service — business logic. Mirror profileService.js."""

import json
import os
import re
import secrets
from datetime import datetime, timezone
from typing import Optional

import bcrypt

from shared.helpers.errors import (
    BadRequestError,
    ConflictError,
    NotFoundError,
    UnauthorizedError,
)

from features.profile.models import profile_model as model

_EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def _normalize_phone(value):
    if value is None or value == "":
        return None
    digits = re.sub(r"\D", "", str(value))
    if len(digits) < 9 or len(digits) > 15:
        raise BadRequestError("Invalid phone number.")
    return int(digits)


async def get_own_profile(user_id: int, db) -> dict:
    profile = await model.fetch_private_profile(user_id, db)
    if not profile:
        raise NotFoundError("Profile not found.")
    return profile


async def get_public_profile(identifier: str, db) -> dict:
    user_id = await model.resolve_user(identifier, db)
    if not user_id:
        raise NotFoundError("Profile not found.")
    profile = await model.fetch_public_profile(user_id, db)
    if not profile:
        raise NotFoundError("Profile not found.")
    return profile


async def edit_profile(user_id: int, data: dict, db) -> dict:
    fields: dict = {}
    if "full_name" in data:
        name = str(data["full_name"] or "").strip()
        if not name or len(name) > 80:
            raise BadRequestError("full_name must contain 1–80 characters.")
        fields["full_name"] = name
    if "bio" in data:
        bio = data["bio"]
        if bio is not None and not isinstance(bio, str):
            raise BadRequestError("bio must be a string or null.")
        if bio and len(bio) > 500:
            raise BadRequestError("bio must not exceed 500 characters.")
        fields["bio"] = bio.strip() if isinstance(bio, str) and bio.strip() else None
    if "avatar_url" in data:
        av = data["avatar_url"]
        if av is not None and not isinstance(av, str):
            raise BadRequestError("avatar_url must be a string or null.")
        av = av.strip() if isinstance(av, str) and av.strip() else None
        if av:
            if len(av) > 2048:
                raise BadRequestError("avatar_url is too long.")
            if not re.match(r"^https?://", av):
                raise BadRequestError("avatar_url must be an HTTP(S) URL.")
        fields["avatar_url"] = av
    if "extra" in data:
        extra = data["extra"]
        if not isinstance(extra, dict):
            raise BadRequestError("extra must be an object.")
        if len(json.dumps(extra).encode("utf-8")) > 16_384:
            raise BadRequestError("extra must not exceed 16 KB.")
        fields["extra"] = json.dumps(extra)

    phone_update = (
        {"provided": False}
        if "phone" not in data
        else {"provided": True, "value": _normalize_phone(data["phone"])}
    )
    profile = await model.update_profile(user_id, fields, phone_update, db)
    if not profile:
        raise NotFoundError("Profile not found.")
    return profile


async def _verify_password(user_id: int, password, db) -> None:
    if not isinstance(password, str) or not password:
        raise BadRequestError("Current password is required.")
    pw_hash = await model.fetch_password_hash(user_id, db)
    if not pw_hash or not bcrypt.checkpw(password.encode(), pw_hash.encode()):
        raise UnauthorizedError("Current password is incorrect.")


async def _revoke_current_session(user_id: int, session: dict, db) -> None:
    jti = (session or {}).get("jti")
    exp = (session or {}).get("exp")
    if not jti or not exp:
        return
    expires_at = datetime.fromtimestamp(exp, timezone.utc).replace(tzinfo=None)
    await model.revoke_current_access_token(user_id, jti, expires_at, db)


async def change_password(user_id: int, current_password, new_password, session: dict, db) -> None:
    await _verify_password(user_id, current_password, db)
    if not isinstance(new_password, str) or len(new_password) < 8 or len(new_password) > 128:
        raise BadRequestError("New password must contain 8–128 characters.")
    if current_password == new_password:
        raise BadRequestError("New password must be different.")
    pw_hash = bcrypt.hashpw(new_password.encode(), bcrypt.gensalt(rounds=12)).decode()
    await model.change_password(user_id, pw_hash, db)
    await _revoke_current_session(user_id, session, db)


async def change_email(user_id: int, password, raw_email, session: dict, db) -> dict:
    await _verify_password(user_id, password, db)
    email = raw_email.strip().lower() if isinstance(raw_email, str) else ""
    if not _EMAIL_RE.match(email) or len(email) > 255:
        raise BadRequestError("Invalid email address.")
    current = await model.fetch_private_profile(user_id, db)
    if not current:
        raise NotFoundError("Profile not found.")
    if current["email"].lower() == email:
        raise BadRequestError("New email must be different.")
    if await model.email_exists(email, user_id, db):
        raise ConflictError("Email is already in use.")
    token = secrets.token_hex(32)
    await model.change_email(user_id, email, token, db)
    await _revoke_current_session(user_id, session, db)
    result = {"email": email, "verification_required": True}
    if os.environ.get("NODE_ENV") != "production":
        result["verification_token"] = token
    return result


async def deactivate(user_id: int, password, session: dict, db) -> None:
    await _verify_password(user_id, password, db)
    await model.deactivate_account(user_id, db)
    await _revoke_current_session(user_id, session, db)
