from typing import List, Optional

from pydantic import BaseModel


class SendMessageRequest(BaseModel):
    content: Optional[str] = None


class DeleteMessagesRequest(BaseModel):
    ids: List[str]
