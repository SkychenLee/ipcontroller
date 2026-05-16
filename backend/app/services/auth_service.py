from passlib.context import CryptContext
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired
from fastapi import HTTPException, status, Request
from fastapi.responses import Response
from datetime import datetime, timedelta
from typing import Optional
from sqlalchemy.orm import Session
from ..models.user import User
from ..config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

class AuthService:
    def __init__(self):
        self.serializer = URLSafeTimedSerializer(settings.SESSION_SECRET)
    
    def hash_password(self, password: str) -> str:
        return pwd_context.hash(password)
    
    def verify_password(self, plain_password: str, hashed_password: str) -> bool:
        return pwd_context.verify(plain_password, hashed_password)
    
    def create_session_token(self, user_id: int) -> str:
        return self.serializer.dumps({"user_id": user_id})
    
    def verify_session_token(self, token: str) -> Optional[int]:
        try:
            data = self.serializer.loads(token, max_age=settings.SESSION_EXPIRE_HOURS * 3600)
            return data.get("user_id")
        except (BadSignature, SignatureExpired):
            return None
    
    def set_session_cookie(self, response: Response, token: str):
        response.set_cookie(
            key="session_token",
            value=token,
            httponly=True,
            secure=False,
            samesite="lax",
            max_age=settings.SESSION_EXPIRE_HOURS * 3600
        )
    
    def clear_session_cookie(self, response: Response):
        response.set_cookie(
            key="session_token",
            value="",
            httponly=True,
            secure=False,
            samesite="lax",
            max_age=0
        )
    
    def get_current_user(self, request: Request, db: Session) -> User:
        token = request.cookies.get("session_token")
        if not token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Not authenticated"
            )
        
        user_id = self.verify_session_token(token)
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired session"
            )
        
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found"
            )
        
        return user
    
    def create_user(self, db: Session, username: str, password: str) -> User:
        hashed_password = self.hash_password(password)
        user = User(username=username, password_hash=hashed_password)
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

auth_service = AuthService()