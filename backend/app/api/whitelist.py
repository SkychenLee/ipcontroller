from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import paramiko
from ..database import get_db
from ..models.user import User
from ..models.ssh_connection import SSHConnection
from ..schemas.whitelist import (
    WhitelistCreate,
    WhitelistRemove,
    ServerWhitelistStatus,
    WhitelistBatchResult
)
from ..services.firewall_service import firewall_service
from ..services.crypto_service import crypto_service
from ..utils.dependencies import get_current_user

router = APIRouter(prefix="/api/whitelist", tags=["whitelist"])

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
            raise HTTPException(status_code=400, detail="Temporary credentials not supported for whitelist management")
        
        return client
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"SSH connection failed: {str(e)}")

@router.get("/servers-status", response_model=List[ServerWhitelistStatus])
def get_all_servers_whitelist_status(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    connections = db.query(SSHConnection).filter(
        SSHConnection.user_id == current_user.id
    ).all()
    
    results = []
    
    for connection in connections:
        try:
            ssh_client = get_ssh_client(connection)
            status = firewall_service.get_firewall_status(ssh_client)
            ssh_client.close()
            
            whitelist_ips = [
                rule.ip_address for rule in status.rules
                if rule.action == "allow" and rule.port == 22
            ]
            
            results.append(ServerWhitelistStatus(
                connection_id=connection.id,
                connection_name=connection.name,
                host=connection.host,
                firewall_type=status.firewall_type,
                is_active=status.is_active,
                whitelist_count=len(whitelist_ips),
                whitelist_ips=whitelist_ips
            ))
        except Exception as e:
            results.append(ServerWhitelistStatus(
                connection_id=connection.id,
                connection_name=connection.name,
                host=connection.host,
                firewall_type="unknown",
                is_active=False,
                whitelist_count=0,
                whitelist_ips=[]
            ))
    
    return results

@router.post("/batch-add", response_model=WhitelistBatchResult)
def batch_add_whitelist(
    whitelist_data: WhitelistCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    connections = db.query(SSHConnection).filter(
        SSHConnection.id.in_(whitelist_data.connection_ids),
        SSHConnection.user_id == current_user.id
    ).all()
    
    if not connections:
        raise HTTPException(status_code=404, detail="No valid connections found")
    
    results = []
    successful_servers = 0
    failed_servers = 0
    total_ips = len(whitelist_data.ip_addresses)
    
    for connection in connections:
        server_result = {
            "connection_id": connection.id,
            "connection_name": connection.name,
            "host": connection.host,
            "success": False,
            "successful_ips": 0,
            "failed_ips": 0,
            "errors": []
        }
        
        try:
            ssh_client = get_ssh_client(connection)
            
            successful_ips = 0
            failed_ips = 0
            
            for ip in whitelist_data.ip_addresses:
                from ..schemas.ip_management import IPRule
                rule = IPRule(
                    ip_address=ip,
                    action="allow",
                    port=22,
                    protocol="tcp",
                    comment=whitelist_data.comment
                )
                
                success, message = firewall_service.add_ip_rule(ssh_client, rule)
                
                if success:
                    successful_ips += 1
                else:
                    failed_ips += 1
                    server_result["errors"].append(f"{ip}: {message}")
            
            ssh_client.close()
            
            server_result["success"] = True
            server_result["successful_ips"] = successful_ips
            server_result["failed_ips"] = failed_ips
            successful_servers += 1
            
        except Exception as e:
            server_result["errors"].append(f"Connection failed: {str(e)}")
            server_result["failed_ips"] = total_ips
            failed_servers += 1
        
        results.append(server_result)
    
    successful_ips_total = sum(r["successful_ips"] for r in results)
    failed_ips_total = sum(r["failed_ips"] for r in results)
    
    return WhitelistBatchResult(
        total_servers=len(connections),
        successful_servers=successful_servers,
        failed_servers=failed_servers,
        total_ips=total_ips * len(connections),
        successful_ips=successful_ips_total,
        failed_ips=failed_ips_total,
        results=results
    )

@router.post("/batch-remove", response_model=WhitelistBatchResult)
def batch_remove_whitelist(
    whitelist_data: WhitelistRemove,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    connections = db.query(SSHConnection).filter(
        SSHConnection.id.in_(whitelist_data.connection_ids),
        SSHConnection.user_id == current_user.id
    ).all()
    
    if not connections:
        raise HTTPException(status_code=404, detail="No valid connections found")
    
    results = []
    successful_servers = 0
    failed_servers = 0
    total_ips = len(whitelist_data.ip_addresses)
    
    for connection in connections:
        server_result = {
            "connection_id": connection.id,
            "connection_name": connection.name,
            "host": connection.host,
            "success": False,
            "successful_ips": 0,
            "failed_ips": 0,
            "errors": []
        }
        
        try:
            ssh_client = get_ssh_client(connection)
            
            successful_ips = 0
            failed_ips = 0
            
            for ip in whitelist_data.ip_addresses:
                from ..schemas.ip_management import IPRule
                rule = IPRule(
                    ip_address=ip,
                    action="allow",
                    port=22,
                    protocol="tcp"
                )
                
                success, message = firewall_service.remove_ip_rule(ssh_client, rule)
                
                if success:
                    successful_ips += 1
                else:
                    failed_ips += 1
                    server_result["errors"].append(f"{ip}: {message}")
            
            ssh_client.close()
            
            server_result["success"] = True
            server_result["successful_ips"] = successful_ips
            server_result["failed_ips"] = failed_ips
            successful_servers += 1
            
        except Exception as e:
            server_result["errors"].append(f"Connection failed: {str(e)}")
            server_result["failed_ips"] = total_ips
            failed_servers += 1
        
        results.append(server_result)
    
    successful_ips_total = sum(r["successful_ips"] for r in results)
    failed_ips_total = sum(r["failed_ips"] for r in results)
    
    return WhitelistBatchResult(
        total_servers=len(connections),
        successful_servers=successful_servers,
        failed_servers=failed_servers,
        total_ips=total_ips * len(connections),
        successful_ips=successful_ips_total,
        failed_ips=failed_ips_total,
        results=results
    )

@router.post("/enable-whitelist-mode")
def enable_whitelist_mode_for_servers(
    connection_ids: List[int],
    whitelist_ips: List[str],
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    connections = db.query(SSHConnection).filter(
        SSHConnection.id.in_(connection_ids),
        SSHConnection.user_id == current_user.id
    ).all()
    
    if not connections:
        raise HTTPException(status_code=404, detail="No valid connections found")
    
    results = []
    
    for connection in connections:
        try:
            ssh_client = get_ssh_client(connection)
            success, message = firewall_service.block_all_ssh_except_whitelist(ssh_client, whitelist_ips)
            ssh_client.close()
            
            results.append({
                "connection_id": connection.id,
                "connection_name": connection.name,
                "success": success,
                "message": message
            })
        except Exception as e:
            results.append({
                "connection_id": connection.id,
                "connection_name": connection.name,
                "success": False,
                "message": str(e)
            })
    
    successful_count = sum(1 for r in results if r["success"])
    
    return {
        "total_servers": len(connections),
        "successful_servers": successful_count,
        "failed_servers": len(connections) - successful_count,
        "results": results
    }