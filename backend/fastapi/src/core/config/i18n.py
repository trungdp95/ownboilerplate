"""config/i18n.py — locale config. Mirror của backend/nodejs/src/core/config/i18n.js."""

import os
from typing import List, Optional


def _unique(values: List[str]) -> List[str]:
    seen: List[str] = []
    for v in values:
        if v and v not in seen:
            seen.append(v)
    return seen


DEFAULT_LOCALE = (os.environ.get("I18N_DEFAULT_LOCALE") or "vi").strip().lower()
SUPPORTED_LOCALES = _unique(
    [s.strip().lower() for s in (os.environ.get("I18N_SUPPORTED_LOCALES") or "vi,en").split(",")]
)
if DEFAULT_LOCALE not in SUPPORTED_LOCALES:
    SUPPORTED_LOCALES.insert(0, DEFAULT_LOCALE)


def normalize_locale(locale) -> Optional[str]:
    if not isinstance(locale, str):
        return None
    exact = locale.strip().lower()
    if exact in SUPPORTED_LOCALES:
        return exact
    base = exact.split("-")[0]
    return base if base in SUPPORTED_LOCALES else None
