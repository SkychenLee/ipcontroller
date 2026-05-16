from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class SessionLogResponse(BaseModel):
    id: int
    user_id: int
    connection_id: int
    session_start: datetime
    session_end: Optional[datetime]
    status: str

    class Config:
        from_attributes = True

class SessionLogDetail(SessionLogResponse):
    commands_executed: Optional[str]
    output_log: Optional[str]