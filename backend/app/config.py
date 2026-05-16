import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    SECRET_KEY: str = os.getenv("SECRET_KEY", "change-this-secret-key-in-production")
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./ssh_controller.db")
    ENCRYPTION_KEY: str = os.getenv("ENCRYPTION_KEY", "32-byte-encryption-key-here")
    SESSION_SECRET: str = os.getenv("SESSION_SECRET", "change-this-session-secret")
    SESSION_EXPIRE_HOURS: int = int(os.getenv("SESSION_EXPIRE_HOURS", "24"))

settings = Settings()