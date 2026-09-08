"""
Pagination helper — parse query params + build response metadata
Usage in controller (FastAPI):
    from fastapi import Query
    async def list_items(page: int = Query(1, ge=1), limit: int = Query(20, ge=1, le=50)):
        page, limit, offset = parse_paging(page, limit)
        items = await service.list_items(limit, offset)
        pagination = build_page_meta(total, page, limit)
        return {'items': items, 'pagination': pagination}
"""

import base64
import json
from typing import Optional, Dict, Any, List
from datetime import datetime


def parse_paging(
    page: Optional[int] = None,
    limit: Optional[int] = None,
    default_limit: int = 20,
    min_limit: int = 1,
    max_limit: int = 50,
) -> tuple[int, int, int]:
    """
    Parse pagination params with safety bounds.
    Returns: (page, limit, offset)
    """
    page = max(int(page) if page else 1, 1)
    limit = min(max(int(limit) if limit else default_limit, min_limit), max_limit)
    offset = (page - 1) * limit

    return page, limit, offset


def build_page_meta(total: int, page: int, limit: int) -> Dict[str, Any]:
    """Build pagination metadata response"""
    return {
        'page': page,
        'limit': limit,
        'total': total,
        'pages': (total + limit - 1) // limit if total > 0 else 1,
    }


def parse_cursor_paging(
    cursor: Optional[str] = None,
    limit: Optional[int] = None,
    default_limit: int = 20,
    max_limit: int = 100,
    direction: str = 'backward',  # backward (newest first) or forward
) -> tuple[Optional[Dict], int, str]:
    """
    Parse cursor pagination params.
    Returns: (cursor_filter, limit, direction)
    cursor_filter: {'timestamp': str, 'id': int | str} or None
    """
    limit = min(max(int(limit) if limit else default_limit, 1), max_limit)
    direction = 'forward' if direction == 'forward' else 'backward'

    cursor_filter = None
    if cursor:
        cursor_filter = decode_cursor(cursor)

    return cursor_filter, limit, direction


def build_cursor_meta(
    items: List[Dict],
    limit: int,
    has_more: Optional[bool] = None,
) -> Dict[str, Any]:
    """Build cursor pagination metadata response"""
    if not items or len(items) == 0:
        return {
            'cursor': None,
            'limit': limit,
            'has_more': False,
            'count': 0,
        }

    # Last item becomes next cursor
    last_item = items[-1]
    next_cursor = encode_item_cursor(last_item)

    # If has_more not explicitly set, assume true if count == limit
    more = has_more if has_more is not None else len(items) == limit

    return {
        'cursor': next_cursor,
        'limit': limit,
        'has_more': more,
        'count': len(items),
    }


def encode_item_cursor(item: Dict[str, Any]) -> Optional[str]:
    """
    Encode cursor from item (expects { created_at, id } at minimum).
    created_at can be datetime.datetime or str (ISO format).

    Payload is base64url(JSON) — NOT "timestamp:id": ISO timestamps contain ':'
    so a plain split would corrupt both halves. JSON also preserves the id type.
    """
    if not item or item.get('created_at') is None or item.get('id') is None:
        return None

    timestamp = item['created_at']
    if isinstance(timestamp, datetime):
        timestamp = timestamp.isoformat()

    payload = json.dumps({'t': timestamp, 'id': item['id']}, separators=(',', ':'))
    return base64.urlsafe_b64encode(payload.encode()).decode()


def decode_cursor(cursor: str) -> Optional[Dict[str, Any]]:
    """Decode cursor back to {'timestamp', 'id'} for the WHERE clause. None if invalid."""
    if not cursor:
        return None

    try:
        decoded = base64.urlsafe_b64decode(cursor.encode()).decode('utf-8')
        data = json.loads(decoded)
        if not isinstance(data, dict) or 't' not in data or 'id' not in data:
            return None
        return {'timestamp': data['t'], 'id': data['id']}
    except Exception:
        # Invalid / tampered cursor
        return None
