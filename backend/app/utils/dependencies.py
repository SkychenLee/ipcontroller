from fastapi import Depends, Request
from sqlalchemy.orm import Session
from ..database import get_db
from ..models.user import User
from ..services.auth_service import auth_service

def get_current_user(
    request: Request,
    db: Session = Depends(get_db)
) -> User:
    return auth_service.get_current_user(request, db)