from typing import Optional

from pydantic import BaseModel


class CreateUpgradeRequest(BaseModel):
    plan_code: str
    days: Optional[int] = 30


class AdminGrantRequest(BaseModel):
    user_id: int
    plan_code: str
    days: int = 7
    note: Optional[str] = None
