"""config/activity.py — Single source of truth cho activity tracking.

Mirror của backend/nodejs/src/core/config/activity.js. Khi bóc sang app:
mở rộng 2 list này bằng entity/action riêng của app.
"""

ACTIVITY_ENTITIES = ["user", "post", "comment", "organization"]

ACTIVITY_ACTIONS = ["view", "like", "save", "share", "click"]


def is_valid_entity(entity_type: str) -> bool:
    return entity_type in ACTIVITY_ENTITIES


def is_valid_action(action: str) -> bool:
    return action in ACTIVITY_ACTIONS
