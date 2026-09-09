"""config/feedback.py — Single source of truth cho app feedback.

Mirror của backend/nodejs/src/core/config/feedback.js.
"""

FEEDBACK_TYPES = ["suggestion", "bug", "feature"]

# Vòng đời admin xử lý: pending → noted → done
FEEDBACK_STATUSES = ["pending", "noted", "done"]


def is_valid_type(type_: str) -> bool:
    return type_ in FEEDBACK_TYPES


def is_valid_status(status: str) -> bool:
    return status in FEEDBACK_STATUSES
