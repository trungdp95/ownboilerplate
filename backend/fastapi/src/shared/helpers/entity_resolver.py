"""
Entity Resolver — support polymorphic entities (entity_type + entity_id)
Apps register their entities, resolver maps type → table + owner column + methods
Usage:
    register_entity('post', {'table': 'posts', 'owner_column': 'author_id'})
    owner = await resolve_entity_owner('post', post_id, db)
    can_modify = await can_user_modify_entity(user_id, 'comment', comment_id, db)
"""

from typing import Any, Dict, Optional, List
import asyncpg


# Global entity registry
_entity_registry: Dict[str, Dict] = {}


def _norm_id(value: Any) -> Optional[str]:
    """Canonical string form of a DB id (int / uuid.UUID / str) so equality checks
    don't silently fail across types (asyncpg returns UUID columns as uuid.UUID,
    integer columns as int, while a user id from a JWT is often a str)."""
    return None if value is None else str(value)


def register_entity(
    entity_type: str,
    config: Dict,
) -> None:
    """
    Register an entity type
    config: { 'table': str, 'owner_column': str, 'soft_delete': str (default: 'deleted_at') }
    """
    if entity_type in _entity_registry:
        print(f"[entity_resolver] Entity type '{entity_type}' already registered, overwriting")

    _entity_registry[entity_type] = {
        'table': config['table'],
        'owner_column': config['owner_column'],
        'soft_delete': config.get('soft_delete', 'deleted_at'),
    }


def get_entity_config(entity_type: str) -> Optional[Dict]:
    """Get entity config"""
    return _entity_registry.get(entity_type)


def is_entity_type_valid(entity_type: str) -> bool:
    """Check if entity type is registered"""
    return entity_type in _entity_registry


def get_registered_entity_types() -> List[str]:
    """Get all registered entity types"""
    return list(_entity_registry.keys())


async def resolve_entity_owner(
    entity_type: str,
    entity_id: Any,
    db: asyncpg.Connection,
) -> Optional[str]:
    """
    Resolve owner of an entity.
    Returns: owner id as a normalized string (int/uuid coerced), or None if not found.
    """
    config = get_entity_config(entity_type)
    if not config:
        raise ValueError(f"Entity type '{entity_type}' not registered")

    table = config['table']
    owner_column = config['owner_column']
    soft_delete = config['soft_delete']

    delete_filter = f"AND {soft_delete} IS NULL" if soft_delete else ""
    query = f"SELECT {owner_column} AS owner_id FROM {table} WHERE id = $1 {delete_filter} LIMIT 1"

    result = await db.fetchrow(query, entity_id)
    return _norm_id(result['owner_id']) if result else None


async def entity_exists(
    entity_type: str,
    entity_id: Any,
    db: asyncpg.Connection,
) -> bool:
    """Check if entity exists"""
    config = get_entity_config(entity_type)
    if not config:
        raise ValueError(f"Entity type '{entity_type}' not registered")

    table = config['table']
    soft_delete = config['soft_delete']

    delete_filter = f"AND {soft_delete} IS NULL" if soft_delete else ""
    query = f"SELECT 1 FROM {table} WHERE id = $1 {delete_filter} LIMIT 1"

    result = await db.fetchrow(query, entity_id)
    return result is not None


async def can_user_modify_entity(
    user_id: Any,
    entity_type: str,
    entity_id: Any,
    db: asyncpg.Connection,
) -> bool:
    """Check if user owns (can modify) entity"""
    if not user_id or not entity_type or not entity_id:
        return False

    try:
        owner = await resolve_entity_owner(entity_type, entity_id, db)
        return owner is not None and owner == _norm_id(user_id)
    except Exception as e:
        print(f"[entity_resolver] can_user_modify_entity error: {e}")
        return False


async def resolve_entity_owners_map(
    entity_type: str,
    entity_ids: List,
    db: asyncpg.Connection,
) -> Dict[str, Optional[str]]:
    """
    Batch check owner for multiple entities of same type.
    Returns: { entity_id(str): owner_id(str) | None, ... } — ids normalized to strings.
    """
    if not entity_ids:
        return {}

    config = get_entity_config(entity_type)
    if not config:
        raise ValueError(f"Entity type '{entity_type}' not registered")

    table = config['table']
    owner_column = config['owner_column']
    soft_delete = config['soft_delete']

    delete_filter = f"AND {soft_delete} IS NULL" if soft_delete else ""
    placeholders = ','.join([f'${i+1}' for i in range(len(entity_ids))])
    query = f"SELECT id, {owner_column} AS owner_id FROM {table} WHERE id IN ({placeholders}) {delete_filter}"

    results = await db.fetch(query, *entity_ids)
    return {_norm_id(row['id']): _norm_id(row['owner_id']) for row in results}


def initialize_standard_entities() -> None:
    """
    Initialize registry with standard entity type names.
    Apps call register_entity to actually configure them.
    """
    standards = [
        'user', 'post', 'comment', 'review', 'rating', 'report',
        'activity', 'bookmark', 'favorite', 'inquiry', 'appointment',
        'booking', 'contact_request', 'question', 'answer',
        'story', 'video', 'content', 'ad_campaign', 'ai_chat_session',
    ]
    print(f"[entity_resolver] Ready to accept registrations for: {', '.join(standards)}")
