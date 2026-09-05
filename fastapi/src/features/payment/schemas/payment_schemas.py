from typing import Any, Optional

from pydantic import BaseModel


class CreatePaymentRequest(BaseModel):
    plan_code: str
    days: int
    payload: dict[str, Any] = {}
