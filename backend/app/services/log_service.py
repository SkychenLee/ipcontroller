from datetime import datetime
from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import desc
from ..models.session_log import SessionLog

class LogService:
    def create_session_log(
        self,
        db: Session,
        user_id: int,
        connection_id: int
    ) -> SessionLog:
        log = SessionLog(
            user_id=user_id,
            connection_id=connection_id,
            session_start=datetime.utcnow(),
            status="active"
        )
        db.add(log)
        db.commit()
        db.refresh(log)
        return log
    
    def end_session_log(
        self,
        db: Session,
        log_id: int,
        commands: Optional[str] = None,
        output: Optional[str] = None,
        status: str = "closed"
    ):
        log = db.query(SessionLog).filter(SessionLog.id == log_id).first()
        if log:
            log.session_end = datetime.utcnow()
            log.commands_executed = commands
            log.output_log = output
            log.status = status
            db.commit()
    
    def get_logs_by_user(
        self,
        db: Session,
        user_id: int,
        limit: int = 100
    ) -> List[SessionLog]:
        return db.query(SessionLog).filter(
            SessionLog.user_id == user_id
        ).order_by(desc(SessionLog.session_start)).limit(limit).all()
    
    def get_log_detail(self, db: Session, log_id: int, user_id: int) -> Optional[SessionLog]:
        return db.query(SessionLog).filter(
            SessionLog.id == log_id,
            SessionLog.user_id == user_id
        ).first()
    
    def get_all_logs(self, db: Session, limit: int = 100) -> List[SessionLog]:
        return db.query(SessionLog).order_by(
            desc(SessionLog.session_start)
        ).limit(limit).all()

log_service = LogService()