from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..models.user import User
from ..schemas.log import SessionLogResponse, SessionLogDetail
from ..services.log_service import log_service
from ..utils.dependencies import get_current_user

router = APIRouter(prefix="/api/logs", tags=["logs"])

@router.get("/", response_model=List[SessionLogResponse])
def get_logs(
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    logs = log_service.get_logs_by_user(db, current_user.id, limit)
    return logs

@router.get("/{log_id}", response_model=SessionLogDetail)
def get_log_detail(
    log_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    log = log_service.get_log_detail(db, log_id, current_user.id)
    
    if not log:
        raise HTTPException(status_code=404, detail="Log not found")
    
    return log