from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import paramiko
from ..database import get_db
from ..models.user import User
from ..models.ssh_connection import SSHConnection
from ..schemas.ip_management import (
    IPRule, 
    IPRuleResponse, 
    FirewallStatus, 
    SSHLogsResponse, 
    BulkIPRequest
)
from ..services.firewall_service import firewall_service
from ..services.crypto_service import crypto_service
from ..utils.dependencies import get_current_user

router = APIRouter(prefix="/api/ip-management", tags=["ip-management"])

def get_ssh_client(connection: SSHConnection) -> paramiko.SSHClient:
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    
    credentials = {
        "host": connection.host,
        "port": connection.port,
        "username": connection.username,
    }
    
    if connection.auth_type == "password" and connection.encrypted_password:
        credentials["password"] = crypto_service.decrypt(connection.encrypted_password)
    elif connection.auth_type == "key":
        import io
        if connection.encrypted_private_key:
            credentials["private_key"] = crypto_service.decrypt(connection.encrypted_private_key)
        if connection.private_key_passphrase:
            credentials["private_key_passphrase"] = crypto_service.decrypt(connection.private_key_passphrase)
    
    try:
        if connection.auth_type == "password":
            client.connect(
                hostname=credentials["host"],
                port=credentials["port"],
                username=credentials["username"],
                password=credentials["password"],
                timeout=10
            )
        elif connection.auth_type == "key":
            key_file = io.StringIO(credentials["private_key"])
            passphrase = credentials.get("private_key_passphrase")
            key = paramiko.RSAKey.from_private_key(key_file, password=passphrase)
            client.connect(
                hostname=credentials["host"],
                port=credentials["port"],
                username=credentials["username"],
                pkey=key,
                timeout=10
            )
        else:
            raise HTTPException(status_code=400, detail="Temporary credentials not supported for IP management")
        
        return client
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"SSH connection failed: {str(e)}")

@router.get("/{connection_id}/status", response_model=FirewallStatus)
def get_firewall_status(
    connection_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    connection = db.query(SSHConnection).filter(
        SSHConnection.id == connection_id,
        SSHConnection.user_id == current_user.id
    ).first()
    
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")
    
    try:
        ssh_client = get_ssh_client(connection)
        status = firewall_service.get_firewall_status(ssh_client)
        ssh_client.close()
        return status
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{connection_id}/rules")
def add_ip_rule(
    connection_id: int,
    rule: IPRule,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    connection = db.query(SSHConnection).filter(
        SSHConnection.id == connection_id,
        SSHConnection.user_id == current_user.id
    ).first()
    
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")
    
    try:
        ssh_client = get_ssh_client(connection)
        success, message = firewall_service.add_ip_rule(ssh_client, rule)
        ssh_client.close()
        
        if not success:
            raise HTTPException(status_code=400, detail=message)
        
        return {"success": True, "message": f"Rule added successfully: {message}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{connection_id}/rules")
def remove_ip_rule(
    connection_id: int,
    rule: IPRule,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    connection = db.query(SSHConnection).filter(
        SSHConnection.id == connection_id,
        SSHConnection.user_id == current_user.id
    ).first()
    
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")
    
    try:
        ssh_client = get_ssh_client(connection)
        success, message = firewall_service.remove_ip_rule(ssh_client, rule)
        ssh_client.close()
        
        if not success:
            raise HTTPException(status_code=400, detail=message)
        
        return {"success": True, "message": f"Rule removed successfully: {message}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{connection_id}/bulk")
def bulk_add_ip_rules(
    connection_id: int,
    request: BulkIPRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    connection = db.query(SSHConnection).filter(
        SSHConnection.id == connection_id,
        SSHConnection.user_id == current_user.id
    ).first()
    
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")
    
    try:
        ssh_client = get_ssh_client(connection)
        results = []
        
        for ip in request.ip_addresses:
            rule = IPRule(ip_address=ip, action=request.action, port=22)
            success, message = firewall_service.add_ip_rule(ssh_client, rule)
            results.append({
                "ip": ip,
                "success": success,
                "message": message
            })
        
        ssh_client.close()
        
        failed_count = sum(1 for r in results if not r["success"])
        
        return {
            "total": len(request.ip_addresses),
            "successful": len(request.ip_addresses) - failed_count,
            "failed": failed_count,
            "results": results
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{connection_id}/logs", response_model=SSHLogsResponse)
def get_ssh_logs(
    connection_id: int,
    lines: int = 100,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    connection = db.query(SSHConnection).filter(
        SSHConnection.id == connection_id,
        SSHConnection.user_id == current_user.id
    ).first()
    
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")
    
    try:
        ssh_client = get_ssh_client(connection)
        logs = firewall_service.get_ssh_logs(ssh_client, lines)
        ssh_client.close()
        
        total_attempts = len(logs)
        failed_attempts = sum(1 for log in logs if log.status == "failed")
        successful_attempts = sum(1 for log in logs if log.status == "success")
        
        return SSHLogsResponse(
            logs=logs,
            total_attempts=total_attempts,
            failed_attempts=failed_attempts,
            successful_attempts=successful_attempts
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{connection_id}/whitelist-only")
def block_all_ssh_except_whitelist(
    connection_id: int,
    whitelist_ips: List[str],
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    connection = db.query(SSHConnection).filter(
        SSHConnection.id == connection_id,
        SSHConnection.user_id == current_user.id
    ).first()
    
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")
    
    try:
        ssh_client = get_ssh_client(connection)
        success, message = firewall_service.block_all_ssh_except_whitelist(ssh_client, whitelist_ips)
        ssh_client.close()
        
        return {"success": success, "message": message}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))