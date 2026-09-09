from pydantic import BaseModel


class RegisterDeviceRequest(BaseModel):
    token: str
    platform: str = "android"


class UnregisterDeviceRequest(BaseModel):
    token: str
