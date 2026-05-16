from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import init_db
from .api import auth, connections, terminal, logs, ip_management, whitelist

app = FastAPI(
    title="SSH Controller",
    description="Web-based SSH connection management, terminal, and IP firewall control",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(connections.router)
app.include_router(terminal.router)
app.include_router(logs.router)
app.include_router(ip_management.router)
app.include_router(whitelist.router)

@app.on_event("startup")
def startup_event():
    init_db()

@app.get("/")
def root():
    return {"message": "SSH Controller API", "version": "1.0.0"}

@app.get("/health")
def health_check():
    return {"status": "healthy"}