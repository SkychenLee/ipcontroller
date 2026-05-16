from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.responses import Response
from sqlalchemy.orm import Session
from ..database import get_db
from ..models.user import User
from ..schemas.user import UserCreate, UserLogin, UserResponse
from ..services.auth_service import auth_service

router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/register", response_model=UserResponse)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    existing_user = db.query(User).filter(User.username == user_data.username).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already registered"
        )
    
    user = auth_service.create_user(db, user_data.username, user_data.password)
    return user

@router.post("/login")
def login(user_data: UserLogin, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == user_data.username).first()
    
    if not user or not auth_service.verify_password(user_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password"
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled"
        )
    
    token = auth_service.create_session_token(user.id)
    auth_service.set_session_cookie(response, token)
    
    return {"message": "Login successful", "user": UserResponse.from_orm(user)}

@router.post("/logout")
def logout(response: Response):
    auth_service.clear_session_cookie(response)
    return {"message": "Logout successful"}

@router.get("/me", response_model=UserResponse)
def get_current_user_info(request: Request, db: Session = Depends(get_db)):
    user = auth_service.get_current_user(request, db)
    return user