"""
Pagination helper — parse query params + build response metadata.

Same contract as backend/nodejs/src/shared/helpers/pagination.js:
    parse_paging(query)         -> {'page', 'limit', 'offset'}
    parse_cursor_paging(query)  -> {'cursor', 'limit', 'direction'}   (cursor stays opaque)
    build_page_meta(total, page, limit)  -> {'page', 'limit', 'total', 'pages'}
    build_cursor_meta(items, limit)      -> {'cursor', 'limit', 'has_more', 'count'}
    encode_item_cursor(item) / decode_cursor(cursor)

Usage (FastAPI):
    from fastapi import Request
    async def list_items(request: Request):
        p = parse_paging(request.query_params)
        items, total = await service.list_items(p['limit'], p['offset'])
        return {'items': items, 'pagination': build_page_meta(total, p['page'], p['limit'])}
"""

import base64
import json
import re
from typing import Any, Dict, List, Mapping, Optional
from datetime import datetime, timezone


def _iso_ms_z(dt: datetime) -> str:
    """Format a datetime like JS Date.toISOString(): millisecond precision, 'Z'
    suffix — so cursors are byte-identical to the ones the node helper emits."""
    utc = dt.astimezone(timezone.utc) if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    return utc.strftime("%Y-%m-%dT%H:%M:%S.") + f"{utc.microsecond // 1000:03d}Z"

_LEADING_INT = re.compile(r"\s*([+-]?\d+)")


def _js_parse_int(value: Any) -> Optional[int]:
    """Mirror JS parseInt(): skip leading whitespace, optional sign, take leading
    digits; anything non-numeric -> None. So `_js_parse_int(x) or fallback` behaves
    exactly like `parseInt(x) || fallback` on the node side (0 and NaN -> fallback)."""
    if value is None:
        return None
    match = _LEADING_INT.match(str(value))
    return int(match.group(1)) if match else None


def parse_paging(
    query: Mapping[str, Any],
    default_limit: int = 20,
    min_limit: int = 1,
    max_limit: int = 50,
) -> Dict[str, int]:
    """Parse ?page & ?limit from a query mapping, with safety bounds.
    Returns: {'page', 'limit', 'offset'}"""
    page = max((_js_parse_int(query.get("page")) or 1), 1)
    limit = min(max((_js_parse_int(query.get("limit")) or default_limit), min_limit), max_limit)
    return {"page": page, "limit": limit, "offset": (page - 1) * limit}


def build_page_meta(total: int, page: int, limit: int) -> Dict[str, Any]:
    """Build offset-pagination metadata."""
    return {
        "page": page,
        "limit": limit,
        "total": total,
        "pages": (total + limit - 1) // limit if total > 0 else 1,  # ceil(total/limit)
    }


def parse_cursor_paging(
    query: Mapping[str, Any],
    default_limit: int = 20,
    max_limit: int = 100,
) -> Dict[str, Any]:
    """Parse ?cursor & ?limit & ?direction from a query mapping.
    Returns: {'cursor', 'limit', 'direction'} — `cursor` stays an opaque string;
    decode it with decode_cursor() in the service layer.
    direction: 'backward' (newest first, default) or 'forward'."""
    limit = min(max((_js_parse_int(query.get("limit")) or default_limit), 1), max_limit)
    cursor = query.get("cursor") or None
    direction = "forward" if query.get("direction") == "forward" else "backward"
    return {"cursor": cursor, "limit": limit, "direction": direction}


def build_cursor_meta(
    items: List[Dict],
    limit: int,
    has_more: Optional[bool] = None,
) -> Dict[str, Any]:
    """Build cursor-pagination metadata. Last item becomes the next cursor."""
    if not items:
        return {"cursor": None, "limit": limit, "has_more": False, "count": 0}

    next_cursor = encode_item_cursor(items[-1])
    # If has_more not given, assume there may be more when the page came back full.
    more = has_more if has_more is not None else len(items) == limit

    return {
        "cursor": next_cursor,
        "limit": limit,
        "has_more": more,
        "count": len(items),
    }


def encode_item_cursor(item: Dict[str, Any]) -> Optional[str]:
    """
    Encode a cursor from an item (expects { created_at, id } at minimum).
    created_at can be datetime.datetime or str (ISO format).

    Payload is base64url(JSON) — NOT "timestamp:id": ISO timestamps contain ':'
    so a plain split would corrupt both halves. JSON also preserves the id type.
    """
    if not item or item.get("created_at") is None or item.get("id") is None:
        return None

    timestamp = item["created_at"]
    if isinstance(timestamp, datetime):
        timestamp = _iso_ms_z(timestamp)

    payload = json.dumps({"t": timestamp, "id": item["id"]}, separators=(",", ":"))
    # rstrip '=' so the output is byte-identical to Node's Buffer.toString('base64url')
    return base64.urlsafe_b64encode(payload.encode()).rstrip(b"=").decode()


def decode_cursor(cursor: str) -> Optional[Dict[str, Any]]:
    """Decode a cursor back to {'timestamp', 'id'} for the WHERE clause. None if invalid."""
    if not cursor:
        return None

    try:
        raw = cursor.encode()
        raw += b"=" * (-len(raw) % 4)  # tolerate the missing base64url padding
        decoded = base64.urlsafe_b64decode(raw).decode("utf-8")
        data = json.loads(decoded)
        if not isinstance(data, dict) or "t" not in data or "id" not in data:
            return None
        return {"timestamp": data["t"], "id": data["id"]}
    except Exception:
        # Invalid / tampered cursor
        return None
