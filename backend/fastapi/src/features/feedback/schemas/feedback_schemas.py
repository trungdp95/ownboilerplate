from typing import Optional

from pydantic import BaseModel


class SubmitFeedbackRequest(BaseModel):
    type: str = "suggestion"
    content: str
    image_url: Optional[str] = None


class ReviewFeedbackRequest(BaseModel):
    status: Optional[str] = None
    admin_note: Optional[str] = None
