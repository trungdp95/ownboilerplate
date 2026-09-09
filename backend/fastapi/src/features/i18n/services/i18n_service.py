"""i18n service — static JSON catalog nạp vào RAM. Mirror i18nService.js.

Translation text là static JSON; DB chỉ lưu preference (user_profiles.language).
"""

import json
import os
from types import MappingProxyType
from typing import Optional

from core.config.i18n import DEFAULT_LOCALE, SUPPORTED_LOCALES, normalize_locale
from shared.helpers.errors import BadRequestError, NotFoundError

from features.i18n.models import language_preference_model as model

_LOCALE_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "locales")


def _load_catalogs():
    out = {}
    for locale in SUPPORTED_LOCALES:
        path = os.path.join(_LOCALE_DIR, f"{locale}.json")
        if not os.path.exists(path):
            raise RuntimeError(f"Missing i18n catalog: {path}")
        with open(path, encoding="utf-8") as f:
            out[locale] = MappingProxyType(json.load(f))
    return out


_CATALOGS = _load_catalogs()


def resolve_locale(value) -> str:
    return normalize_locale(value) or DEFAULT_LOCALE


def get_languages(current) -> dict:
    return {"supported": list(SUPPORTED_LOCALES), "current": resolve_locale(current)}


def get_catalog(locale) -> dict:
    language = resolve_locale(locale)
    translations = _CATALOGS[language]
    return {"language": language, "translations": dict(translations), "count": len(translations)}


def translate(key: str, locale, params: Optional[dict] = None) -> str:
    language = resolve_locale(locale)
    template = _CATALOGS.get(language, {}).get(key) or _CATALOGS.get(DEFAULT_LOCALE, {}).get(key) or key
    for name, value in (params or {}).items():
        template = template.replace(f"{{{name}}}", str(value))
    return template


def resolve_request_locale(request) -> str:
    """Không tra DB — client gửi locale đã chọn qua query/header. Mirror languageMiddleware.js."""
    return (
        normalize_locale(request.query_params.get("lang"))
        or normalize_locale(request.headers.get("x-app-language"))
        or normalize_locale(request.headers.get("accept-language"))
        or DEFAULT_LOCALE
    )


async def get_preference(user_id: int, db) -> str:
    return resolve_locale(await model.fetch_user_language(user_id, db))


async def set_preference(user_id: int, locale, db) -> str:
    language = normalize_locale(locale)
    if not language:
        raise BadRequestError("Unsupported language.")
    saved = await model.update_user_language(user_id, language, db)
    if not saved:
        raise NotFoundError("User profile not found.")
    return saved
