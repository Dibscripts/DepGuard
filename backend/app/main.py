
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.db.database import engine
from app.models import Project, Scan, ScanDependency, VulnerabilityFinding, Settings, Workspace, User, WorkspaceMembership, WorkspaceDeletionRecord

from app.api.projects import router as project_router
from app.api.scans import router as scan_router
from app.api.scan_history import router as scan_history_router
from app.api.settings import router as settings_router
from app.api.github import router as github_router
from app.api.auth import router as auth_router
from app.api.audit_logs import router as audit_logs_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield


app = FastAPI(
    title="DepGuard API",
    description="Open-Source Dependency and License Auditor",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(project_router)
app.include_router(scan_router)
app.include_router(scan_history_router)
app.include_router(settings_router)
app.include_router(github_router)
app.include_router(auth_router)
app.include_router(audit_logs_router)


@app.get("/")
def root():
    return {
        "message": "Welcome to DepGuard API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "DepGuard"
    }


@app.get("/db-check")
def database_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "success",
            "message": "MariaDB connection successful!"
        }

    except Exception:
        return {
            "status": "error",
            "message": "Database connection failed."
        }
