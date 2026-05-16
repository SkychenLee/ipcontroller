from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..models.user import User
from ..models.ssh_connection import SSHConnection
from ..schemas.connection import (
    ConnectionCreate,
    ConnectionUpdate,
    ConnectionResponse,
    ConnectionTest
)
from ..services.auth_service import auth_service
from ..services.crypto_service import crypto_service
from ..services.ssh_service import ssh_service
from ..utils.dependencies import get_current_user

router = APIRouter(prefix="/api/connections", tags=["connections"])

@router.get("/", response_model=List[ConnectionResponse])
def get_connections(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    connections = db.query(SSHConnection).filter(
        SSHConnection.user_id == current_user.id
    ).all()
    return connections

@router.post("/", response_model=ConnectionResponse)
def create_connection(
    connection_data: ConnectionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if connection_data.auth_type == "password" and not connection_data.password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password required for password authentication"
        )
    
    if connection_data.auth_type == "key" and not connection_data.private_key:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Private key required for key authentication"
        )
    
    connection = SSHConnection(
        user_id=current_user.id,
        name=connection_data.name,
        host=connection_data.host,
        port=connection_data.port,
        username=connection_data.username,
        auth_type=connection_data.auth_type
    )
    
    if connection_data.auth_type == "password":
        connection.encrypted_password = crypto_service.encrypt(connection_data.password)
    elif connection_data.auth_type == "key":
        connection.encrypted_private_key = crypto_service.encrypt(connection_data.private_key)
        if connection_data.private_key_passphrase:
            connection.private_key_passphrase = crypto_service.encrypt(connection_data.private_key_passphrase)
    
    db.add(connection)
    db.commit()
    db.refresh(connection)
    
    return connection

@router.get("/{connection_id}", response_model=ConnectionResponse)
def get_connection(
    connection_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    connection = db.query(SSHConnection).filter(
        SSHConnection.id == connection_id,
        SSHConnection.user_id == current_user.id
    ).first()
    
    if not connection:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Connection not found"
        )
    
    return connection

@router.put("/{connection_id}", response_model=ConnectionResponse)
def update_connection(
    connection_id: int,
    connection_data: ConnectionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    connection = db.query(SSHConnection).filter(
        SSHConnection.id == connection_id,
        SSHConnection.user_id == current_user.id
    ).first()
    
    if not connection:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Connection not found"
        )
    
    update_data = connection_data.dict(exclude_unset=True)
    
    for field, value in update_data.items():
        if field == "password" and value:
            connection.encrypted_password = crypto_service.encrypt(value)
        elif field == "private_key" and value:
            connection.encrypted_private_key = crypto_service.encrypt(value)
        elif field == "private_key_passphrase" and value:
            connection.private_key_passphrase = crypto_service.encrypt(value)
        elif hasattr(connection, field) and field not in ["password", "private_key", "private_key_passphrase"]:
            setattr(connection, field, value)
    
    db.commit()
    db.refresh(connection)
    
    return connection

@router.delete("/{connection_id}")
def delete_connection(
    connection_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    connection = db.query(SSHConnection).filter(
        SSHConnection.id == connection_id,
        SSHConnection.user_id == current_user.id
    ).first()
    
    if not connection:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Connection not found"
        )
    
    db.delete(connection)
    db.commit()
    
    return {"message": "Connection deleted successfully"}

@router.post("/test")
def test_connection(connection_data: ConnectionTest):
    success, message = ssh_service.test_connection(
        host=connection_data.host,
        port=connection_data.port,
        username=connection_data.username,
        auth_type=connection_data.auth_type,
        password=connection_data.password,
        private_key=connection_data.private_key,
        private_key_passphrase=connection_data.private_key_passphrase
    )
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=message
        )
    
    return {"success": True, "message": message}

@router.post("/{connection_id}/test")
def test_saved_connection(
    connection_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    connection = db.query(SSHConnection).filter(
        SSHConnection.id == connection_id,
        SSHConnection.user_id == current_user.id
    ).first()
    
    if not connection:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Connection not found"
        )
    
    credentials = ssh_service.get_connection_credentials(connection)
    
    success, message = ssh_service.test_connection(
        host=credentials["host"],
        port=credentials["port"],
        username=credentials["username"],
        auth_type=credentials["auth_type"],
        password=credentials.get("password"),
        private_key=credentials.get("private_key"),
        private_key_passphrase=credentials.get("private_key_passphrase")
    )
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=message
        )
    
    return {"success": True, "message": message}