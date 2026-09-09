from pydantic import BaseModel


class SetLanguageRequest(BaseModel):
    language: str
