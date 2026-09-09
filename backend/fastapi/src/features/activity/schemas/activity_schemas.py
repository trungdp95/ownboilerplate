from typing import Union

from pydantic import BaseModel


class RecordEventRequest(BaseModel):
    entity_type: str
    entity_id: Union[str, int]
    action: str
