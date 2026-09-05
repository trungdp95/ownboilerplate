import os

import asyncpg
from dotenv import load_dotenv

load_dotenv()

POOL_CONFIG = {
    "host": os.environ.get("DB_HOST", "localhost"),
    "port": int(os.environ.get("DB_PORT", "5432")),
    "database": os.environ.get("DB_DATABASE", "homematch"),
    "user": os.environ.get("DB_USER", "postgres"),
    "password": os.environ.get("DB_PASSWORD"),
    "min_size": 1,
    "max_size": 20,  # Maximum number of clients in the pool
}

_pool: asyncpg.Pool | None = None


async def init_pool() -> asyncpg.Pool:
    """Create the global connection pool (idempotent)."""
    global _pool
    if _pool is None:
        _pool = await asyncpg.create_pool(**POOL_CONFIG)
        print("✅ Database connected")
    return _pool


async def get_pool() -> asyncpg.Pool:
    if _pool is None:
        await init_pool()
    return _pool


async def close_pool() -> None:
    """Gracefully close the pool (call on shutdown)."""
    global _pool
    if _pool is not None:
        await _pool.close()
        _pool = None
        print("Database pool closed")


async def get_db():
    """FastAPI dependency — yields a single connection for the request lifetime.

    Models receive this connection and run queries on it. asyncpg uses the same
    $1/$2 placeholder syntax as node-postgres, so the SQL in migrations and the
    TODO comments in the model files carry over 1:1.
    """
    pool = await get_pool()
    async with pool.acquire() as conn:
        yield conn
