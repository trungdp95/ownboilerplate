from typing import Optional, Union

from pydantic import BaseModel


class CreateReportRequest(BaseModel):
    entity_type: str
    entity_id: Union[str, int]
    reason: str
    description: Optional[str] = None


class ReviewReportRequest(BaseModel):
    action: str  # reviewing | resolve | dismiss
    resolution_notes: Optional[str] = None
