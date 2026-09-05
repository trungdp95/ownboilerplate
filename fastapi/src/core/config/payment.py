# config/payment.py — Payment configuration for bank transfer (SePay)
# This is the single source of truth for payment plans and pricing

# Payment plans configuration
PAYMENT_PLANS = {
    "free": {
        "code": "free",
        "name": "Gói miễn phí",
        "description": "Dùng thử — đủ để bắt đầu.",
        "price_per_day": 0,
        "sort_order": 0,
    },
    "basic": {
        "code": "basic",
        "name": "Gói cơ bản",
        "description": "Cho người cần dùng cơ bản.",
        "price_per_day": 3300,
        "sort_order": 1,
    },
    "standard": {
        "code": "standard",
        "name": "Gói chuẩn",
        "description": "Cho người dùng chuyên nghiệp.",
        "price_per_day": 32400,
        "sort_order": 2,
    },
    "expert": {
        "code": "expert",
        "name": "Gói chuyên gia",
        "description": "Cho doanh nghiệp lớn.",
        "price_per_day": 64800,
        "sort_order": 3,
    },
}

# Reference code prefix for bank transfer
# Must match the "Payment Code Structure" configured on SePay Dashboard
REF_CODE_PREFIX = "PAY"

# Allowed plan durations (in days)
PLAN_DURATIONS = [7, 15, 30, 60]


def compute_payment_amount(plan_code: str, days: int) -> dict:
    """Calculate payment amount for a plan based on days.

    Must match the frontend calculation exactly.
    """
    plan = PAYMENT_PLANS.get(plan_code)
    if not plan:
        return {"total": 0}
    return {"total": plan["price_per_day"] * int(days)}


def get_plan(plan_code: str) -> dict:
    """Get plan by code."""
    return PAYMENT_PLANS.get(plan_code) or PAYMENT_PLANS["free"]
