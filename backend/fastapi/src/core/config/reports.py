"""config/reports.py — Single source of truth cho abuse reports.

Mirror của backend/nodejs/src/core/config/reports.js.
"""

REPORT_REASONS = [
    "spam",
    "harassment",
    "inappropriate",
    "misinformation",
    "scam",
    "impersonation",
    "other",
]

# Vòng đời: open → reviewing → resolved | rejected
REPORT_STATUSES = ["open", "reviewing", "resolved", "rejected"]

# action ở PATCH → status đích
REPORT_ACTIONS = {
    "reviewing": "reviewing",
    "resolve": "resolved",
    "dismiss": "rejected",
}


def is_valid_reason(reason: str) -> bool:
    return reason in REPORT_REASONS
