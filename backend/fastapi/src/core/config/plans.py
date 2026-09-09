"""config/plans.py — SINGLE SOURCE OF TRUTH cho mọi gói + guard policy.

Mirror của backend/nodejs/src/core/config/plans.js. Đây là file DUY NHẤT cần sửa
khi thêm/bớt gói hoặc đổi guard. Guard middleware tự đọc policy từ đây (merge
với plans.features trong DB nếu có: DB → file này).

⚠️  Nội dung gói bên dưới còn mang tính domain (giữ khớp nodejs để 2 stack cùng
seed/guard). Khi bóc sang app: thay bằng gói + guard của app.
"""

from typing import Any, Dict, Optional

PLANS: Dict[str, Dict[str, Any]] = {
    "free": {
        "code": "free",
        "name": "Gói miễn phí",
        "description": "Dùng thử — đủ để bắt đầu.",
        "price_per_day": 0,
        "sort_order": 0,
        "guards": {
            "listing.daily": 2,
            "listing.monthly": 15,
            "image.max": 5,
            "description.max_chars": 2000,
            "phone_view.daily": 10,
            "saved_search.max": 5,
            "push.price": 5000,
            "push.manual_max": 0,
            "push.auto_interval_days": None,
            "feature.verified_badge": False,
            "feature.priority_listing": False,
            "feature.analytics": False,
            "feature.custom_slug": False,
            "feature.no_watermark": False,
        },
    },
    "basic": {
        "code": "basic",
        "name": "Quẹt bán chuyên",
        "description": "Cho người cần bán nhanh — ưu tiên hiển thị cao hơn.",
        "price_per_day": 3300,
        "sort_order": 1,
        "guards": {
            "listing.daily": 2,
            "listing.monthly": 30,
            "image.max": 10,
            "description.max_chars": 5000,
            "phone_view.daily": 30,
            "saved_search.max": 20,
            "push.price": 5000,
            "push.manual_max": 1,
            "push.auto_interval_days": None,
            "feature.verified_badge": False,
            "feature.priority_listing": True,
            "feature.analytics": True,
            "feature.custom_slug": True,
            "feature.no_watermark": False,
        },
    },
    "standard": {
        "code": "standard",
        "name": "Quẹt chuyên nghiệp",
        "description": "Cho môi giới chuyên nghiệp — nổi bật trong kết quả tìm kiếm.",
        "price_per_day": 32400,
        "sort_order": 2,
        "guards": {
            "listing.daily": 5,
            "listing.monthly": 100,
            "image.max": 15,
            "description.max_chars": 8000,
            "phone_view.daily": 50,
            "saved_search.max": 50,
            "push.price": 5000,
            "push.manual_max": 2,
            "push.auto_interval_days": None,
            "feature.verified_badge": True,
            "feature.priority_listing": True,
            "feature.analytics": True,
            "feature.custom_slug": True,
            "feature.no_watermark": False,
        },
    },
    "expert": {
        "code": "expert",
        "name": "Chuyên gia",
        "description": "Cho sàn giao dịch lớn — tin nổi bật trang chủ.",
        "price_per_day": 64800,
        "sort_order": 3,
        "guards": {
            "listing.daily": 5,
            "listing.monthly": None,
            "image.max": 30,
            "description.max_chars": 20000,
            "phone_view.daily": 200,
            "saved_search.max": 200,
            "push.price": 5000,
            "push.manual_max": None,
            "push.auto_interval_days": 5,
            "feature.verified_badge": True,
            "feature.priority_listing": True,
            "feature.analytics": True,
            "feature.custom_slug": True,
            "feature.no_watermark": True,
        },
    },
}

REF_CODE_PREFIX = "QN"
ALLOWED_DURATIONS = [7, 15, 30, 60]


def compute_plan_amount(plan_code: str, days: int) -> int:
    plan = PLANS.get(plan_code)
    if not plan:
        return 0
    return plan["price_per_day"] * days


PLAN_DURATIONS: Dict[str, Dict[int, int]] = {
    code: {d: compute_plan_amount(code, d) for d in ALLOWED_DURATIONS}
    for code in ("basic", "standard", "expert")
}


def get_plan_guard(plan_code: str, guard_key: str, db_features: Optional[dict] = None):
    plan = PLANS.get(plan_code) or PLANS["free"]
    if db_features:
        from_db = db_features.get(guard_key)
        if from_db is not None:
            return from_db
    return plan.get("guards", {}).get(guard_key)


def resolve_guards(plan_code: str, db_features: Optional[dict] = None) -> dict:
    plan = PLANS.get(plan_code) or PLANS["free"]
    base = dict(PLANS["free"].get("guards", {}))
    base.update(plan.get("guards", {}))
    if isinstance(db_features, dict):
        for k, v in db_features.items():
            if v is not None:
                base[k] = v
    return base
