from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class ConnectionCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    host: str
    port: int = Field(default=22, ge=1, le=65535)
    username: str
    auth_type: str = Field(..., pattern="^(password|key|temporary)$")
    password: Optional[str] = None
    private_key: Optional[str] = None
    private_key_passphrase: Optional[str] = None

class ConnectionUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    host: Optional[str] = None
    port: Optional[int] = Field(None, ge=1, le=65535)
    username: Optional[str] = None
    auth_type: Optional[str] = Field(None, pattern="^(password|key|temporary)$")
    password: Optional[str] = None
    private_key: Optional[str] = None
    private_key_passphrase: Optional[str] = None

class ConnectionResponse(BaseModel):
    id: int
    name: str
    host: str
    port: int
    username: str
    auth_type: str
    created_at: datetime
    last_used_at: Optional[datetime]

    class Config:
        from_attributes = True

class ConnectionTest(BaseModel):
    host: str
    port: int = Field(default=22, ge=1, le=65535)
    username: str
    auth_type: str
    password: Optional[str] = None
    private_key: Optional[str] = None
    private_key_passphrase: Optional[str] = None