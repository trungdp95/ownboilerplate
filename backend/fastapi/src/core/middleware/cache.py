"""
Cache middleware for FastAPI — in-memory response caching with TTL
Usage:
    from fastapi import FastAPI
    from core.middleware.cache import CacheMiddleware

    app = FastAPI()
    app.add_middleware(CacheMiddleware)

    # Or use as dependency:
    @router.get('/data')
    async def get_data(request: Request):
        return await cache_response(request, get_data_impl, ttl_seconds=300)
"""

import json
import time
from typing import Dict, Optional, Set, Any, Callable
from datetime import datetime


class CacheStore:
    """In-memory cache store with TTL and tag support"""

    def __init__(self):
        self.store: Dict[str, Dict[str, Any]] = {}
        self.hits = 0
        self.misses = 0
        self._last_sweep = time.time()
        # NOTE: no background task is started here — this object is created at
        # import time, when there is no running event loop. Expired entries are
        # swept opportunistically on writes; call start_cache_cleanup() from the
        # app lifespan if you want a dedicated periodic sweep.

    def cleanup_expired(self):
        """Remove expired entries"""
        now = time.time()
        self._last_sweep = now
        expired_keys = [k for k, v in self.store.items() if v['expires_at'] < now]
        for key in expired_keys:
            del self.store[key]

    def _maybe_sweep(self):
        """Sweep expired entries at most once every 5 minutes (cheap, sync)."""
        if time.time() - self._last_sweep > 5 * 60:
            self.cleanup_expired()

    def get(self, key: str) -> Optional[Dict]:
        """Get from cache if not expired"""
        if key not in self.store:
            self.misses += 1
            return None

        entry = self.store[key]
        if entry['expires_at'] < time.time():
            self.misses += 1
            del self.store[key]
            return None

        self.hits += 1
        return entry['data']

    def set(self, key: str, data: Any, ttl_seconds: int, tags: Optional[Set[str]] = None):
        """Store in cache with TTL and optional tags"""
        self._maybe_sweep()
        self.store[key] = {
            'data': data,
            'expires_at': time.time() + ttl_seconds,
            'tags': tags or set(),
        }

    def invalidate(self, *patterns: str):
        """Remove cache entries matching patterns"""
        for key in list(self.store.keys()):
            if any(p in key for p in patterns):
                del self.store[key]

    def invalidate_by_tag(self, *tags: str):
        """Remove cache entries by tag"""
        tag_set = set(tags)
        for key in list(self.store.keys()):
            entry = self.store[key]
            if entry['tags'] and any(t in entry['tags'] for t in tags):
                del self.store[key]

    def clear(self):
        """Clear all cache"""
        self.store.clear()
        self.hits = 0
        self.misses = 0
        self._last_sweep = time.time()

    def get_stats(self) -> Dict[str, Any]:
        """Get cache statistics"""
        total = self.hits + self.misses
        hit_rate = (self.hits / total * 100) if total > 0 else 0
        return {
            'hits': self.hits,
            'misses': self.misses,
            'hit_rate': f"{hit_rate:.2f}%",
            'entries': len(self.store),
        }


# Global cache instance
_cache_store = CacheStore()


def get_cache_store() -> CacheStore:
    """Get global cache store instance"""
    return _cache_store


async def cache_response(
    request,
    handler_fn: Callable,
    ttl_seconds: int = 300,
    visibility: str = 'public',
    tags: Optional[Set[str]] = None,
) -> Dict[str, Any]:
    """
    Wrap handler to cache response
    Usage:
        @router.get('/data')
        async def get_data(request: Request):
            return await cache_response(request, _get_data_impl, ttl_seconds=300)

        async def _get_data_impl() -> Dict:
            # Your actual logic
            return {'data': ...}
    """
    if request.method != 'GET':
        return await handler_fn()

    cache = get_cache_store()
    cache_key = str(request.url)

    # Try cache hit
    cached = cache.get(cache_key)
    if cached is not None:
        return {
            **cached,
            'headers': {'X-Cache': 'HIT'},
        }

    # Cache miss — call handler
    result = await handler_fn() if callable(handler_fn) else handler_fn
    cache.set(cache_key, result, ttl_seconds, tags=tags)

    return {
        **result,
        'headers': {'X-Cache': 'MISS'},
    }


def invalidate_cache(*patterns: str):
    """Invalidate cache by URL patterns"""
    cache = get_cache_store()
    cache.invalidate(*patterns)


def invalidate_cache_by_tag(*tags: str):
    """Invalidate cache by tags"""
    cache = get_cache_store()
    cache.invalidate_by_tag(*tags)


def clear_cache():
    """Clear all cache (testing/restart)"""
    cache = get_cache_store()
    cache.clear()


def get_cache_stats() -> Dict[str, Any]:
    """Get cache statistics"""
    cache = get_cache_store()
    return cache.get_stats()


def cache_for_headers(seconds: int) -> Dict[str, str]:
    """Return HTTP Cache-Control headers only (no server-side caching)"""
    return {
        'Cache-Control': f'public, max-age={seconds}, stale-while-revalidate={seconds * 10}',
    }


async def start_cache_cleanup(interval_seconds: int = 5 * 60) -> None:
    """Optional periodic sweep — schedule from the app lifespan, e.g.:

        @asynccontextmanager
        async def lifespan(app):
            task = asyncio.create_task(start_cache_cleanup())
            yield
            task.cancel()
    """
    import asyncio

    while True:
        await asyncio.sleep(interval_seconds)
        try:
            get_cache_store().cleanup_expired()
        except Exception as e:  # noqa: BLE001
            print(f"[cache] cleanup error: {e}")
