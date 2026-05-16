import paramiko
import asyncio
from typing import Optional, Tuple
from datetime import datetime
from sqlalchemy.orm import Session
from ..models.ssh_connection import SSHConnection
from ..models.session_log import SessionLog
from .crypto_service import crypto_service

class SSHService:
    def __init__(self):
        self.active_sessions = {}
    
    def test_connection(
        self,
        host: str,
        port: int,
        username: str,
        auth_type: str,
        password: Optional[str] = None,
        private_key: Optional[str] = None,
        private_key_passphrase: Optional[str] = None
    ) -> Tuple[bool, str]:
        client = paramiko.SSHClient()
        client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
        
        try:
            if auth_type == "password":
                if not password:
                    return False, "Password required for password authentication"
                client.connect(
                    hostname=host,
                    port=port,
                    username=username,
                    password=password,
                    timeout=10
                )
            elif auth_type == "key":
                if not private_key:
                    return False, "Private key required for key authentication"
                key = paramiko.RSAKey.from_private_key_file(
                    private_key,
                    password=private_key_passphrase
                ) if private_key_passphrase else paramiko.RSAKey.from_private_key_file(private_key)
                client.connect(
                    hostname=host,
                    port=port,
                    username=username,
                    pkey=key,
                    timeout=10
                )
            else:
                return False, "Invalid authentication type"
            
            client.close()
            return True, "Connection successful"
        
        except paramiko.AuthenticationException:
            return False, "Authentication failed"
        except paramiko.SSHException as e:
            return False, f"SSH error: {str(e)}"
        except Exception as e:
            return False, f"Connection failed: {str(e)}"
    
    def get_connection_credentials(self, connection: SSHConnection) -> dict:
        credentials = {
            "host": connection.host,
            "port": connection.port,
            "username": connection.username,
            "auth_type": connection.auth_type
        }
        
        if connection.auth_type == "password" and connection.encrypted_password:
            credentials["password"] = crypto_service.decrypt(connection.encrypted_password)
        elif connection.auth_type == "key":
            if connection.encrypted_private_key:
                credentials["private_key"] = crypto_service.decrypt(connection.encrypted_private_key)
            if connection.private_key_passphrase:
                credentials["private_key_passphrase"] = crypto_service.decrypt(connection.private_key_passphrase)
        
        return credentials
    
    async def create_ssh_channel(self, connection: SSHConnection) -> paramiko.Channel:
        credentials = self.get_connection_credentials(connection)
        client = paramiko.SSHClient()
        client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
        
        loop = asyncio.get_event_loop()
        
        def connect():
            if credentials["auth_type"] == "password":
                client.connect(
                    hostname=credentials["host"],
                    port=credentials["port"],
                    username=credentials["username"],
                    password=credentials["password"],
                    timeout=10
                )
            elif credentials["auth_type"] == "key":
                import io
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
        
        await loop.run_in_executor(None, connect)
        
        channel = client.invoke_shell(term='xterm', width=80, height=24)
        channel.setblocking(0)
        
        return client, channel
    
    def update_last_used(self, db: Session, connection_id: int):
        connection = db.query(SSHConnection).filter(SSHConnection.id == connection_id).first()
        if connection:
            connection.last_used_at = datetime.utcnow()
            db.commit()

ssh_service = SSHService()