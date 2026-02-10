from datetime import datetime
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from routes.upload import router as upload_router
from routes.jobs import router as jobs_router
from routes.results import router as results_router
from routes.reports import router as reports_router
from routes.history import router as history_router
from history import load_history
from jobs import Job, JobStatus, register_job

app = FastAPI(title="Genetic Health Analyzer")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload_router, prefix="/api")
app.include_router(jobs_router, prefix="/api")
app.include_router(results_router, prefix="/api")
app.include_router(reports_router, prefix="/api")
app.include_router(history_router, prefix="/api")


@app.on_event("startup")
def restore_history():
    for entry in load_history():
        job = Job(
            id=entry["job_id"],
            subject_name=entry.get("subject_name"),
            status=JobStatus.COMPLETE,
            progress=1.0,
            step_detail="Analysis complete",
            created_at=datetime.fromisoformat(entry["created_at"]),
            completed_at=datetime.fromisoformat(entry["completed_at"]),
            snp_count=entry.get("snp_count", 0),
        )
        register_job(job)

# In production, serve the built React app:
frontend_dist = Path(__file__).parent.parent / "frontend" / "dist"
if frontend_dist.exists():
    app.mount("/", StaticFiles(directory=str(frontend_dist), html=True), name="frontend")
