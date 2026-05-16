from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from sqlalchemy.orm import Session
import asyncio
import json
from ..database import get_db
from ..models.user import User
from ..models.ssh_connection import SSHConnection
from ..services.auth_service import auth_service
from ..services.ssh_service import ssh_service
from ..services.log_service import log_service

router = APIRouter(tags=["terminal"])

class ConnectionManager:
    def __init__(self):
        self.active_connections = {}
    
    async def connect(self, websocket: WebSocket, connection_id: int):
        await websocket.accept()
        if connection_id not in self.active_connections:
            self.active_connections[connection_id] = []
        self.active_connections[connection_id].append(websocket)
    
    def disconnect(self, websocket: WebSocket, connection_id: int):
        if connection_id in self.active_connections:
            if websocket in self.active_connections[connection_id]:
                self.active_connections[connection_id].remove(websocket)
            if not self.active_connections[connection_id]:
                del self.active_connections[connection_id]

manager = ConnectionManager()

@router.websocket("/ws/terminal/{connection_id}")
async def websocket_terminal(
    websocket: WebSocket,
    connection_id: int
):
    token = websocket.cookies.get("session_token")
    if not token:
        await websocket.close(code=4001, reason="Not authenticated")
        return
    
    user_id = auth_service.verify_session_token(token)
    if not user_id:
        await websocket.close(code=4001, reason="Invalid or expired session")
        return
    
    db = next(get_db())
    
    try:
        user = db.query(User).filter(User.id == user_id).first()
        if not user or not user.is_active:
            await websocket.close(code=4003, reason="User not found or inactive")
            return
        
        connection = db.query(SSHConnection).filter(
            SSHConnection.id == connection_id,
            SSHConnection.user_id == user.id
        ).first()
        
        if not connection:
            await websocket.close(code=4004, reason="Connection not found")
            return
        
        await manager.connect(websocket, connection_id)
        
        session_log = log_service.create_session_log(
            db=db,
            user_id=user.id,
            connection_id=connection.id
        )
        
        ssh_client, ssh_channel = None, None
        commands_log = []
        output_buffer = ""
        
        try:
            ssh_client, ssh_channel = await ssh_service.create_ssh_channel(connection)
            ssh_service.update_last_used(db, connection.id)
            
            await websocket.send_json({"type": "connected", "message": "SSH connection established"})
            
            async def read_from_ssh():
                nonlocal output_buffer
                loop = asyncio.get_event_loop()
                while True:
                    try:
                        if ssh_channel.recv_ready():
                            data = await loop.run_in_executor(None, ssh_channel.recv, 1024)
                            if data:
                                output = data.decode('utf-8', errors='ignore')
                                output_buffer += output
                                await websocket.send_json({"type": "output", "data": output})
                        await asyncio.sleep(0.01)
                    except Exception:
                        break
            
            read_task = asyncio.create_task(read_from_ssh())
            
            while True:
                try:
                    data = await websocket.receive_text()
                    message = json.loads(data)
                    
                    if message["type"] == "input":
                        command = message["data"]
                        if command and not command.startswith('\x00'):
                            if command in ['\n', '\r', '\r\n']:
                                commands_log.append(output_buffer.strip().split('\n')[-1] if output_buffer.strip() else "")
                            ssh_channel.send(command)
                    
                    elif message["type"] == "resize":
                        rows = message.get("rows", 24)
                        cols = message.get("cols", 80)
                        ssh_channel.resize_pty(width=cols, height=rows)
                    
                    elif message["type"] == "ping":
                        await websocket.send_json({"type": "pong"})
                
                except WebSocketDisconnect:
                    break
                except Exception as e:
                    print(f"WebSocket error: {e}")
                    break
        
        finally:
            if read_task:
                read_task.cancel()
            
            if ssh_channel:
                ssh_channel.close()
            if ssh_client:
                ssh_client.close()
            
            log_service.end_session_log(
                db=db,
                log_id=session_log.id,
                commands=json.dumps(commands_log) if commands_log else None,
                output=output_buffer if output_buffer else None,
                status="closed"
            )
    
    except Exception as e:
        print(f"Terminal error: {e}")
        await websocket.send_json({"type": "error", "message": str(e)})
    
    finally:
        manager.disconnect(websocket, connection_id)
        await websocket.close()