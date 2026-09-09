from typing import List, Optional, Union

from pydantic import BaseModel


class SubmitRatingRequest(BaseModel):
    subject_type: str
    subject_id: Union[str, int]
    rating: int
    body: Optional[str] = None
    tags: Optional[List[str]] = None
