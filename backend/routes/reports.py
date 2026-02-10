from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from config import UPLOADS_DIR
from jobs import get_job, JobStatus

router = APIRouter()

REPORT_FILES = {
    "genetic": "EXHAUSTIVE_GENETIC_REPORT.md",
    "disease": "EXHAUSTIVE_DISEASE_RISK_REPORT.md",
    "protocol": "ACTIONABLE_HEALTH_PROTOCOL_V3.md",
}


@router.get("/reports/{job_id}/{report_type}")
async def download_report(job_id: str, report_type: str):
    if report_type not in REPORT_FILES:
        raise HTTPException(400, f"Invalid report type. Choose from: {', '.join(REPORT_FILES.keys())}")

    job = get_job(job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    if job.status != JobStatus.COMPLETE:
        raise HTTPException(400, f"Analysis not complete. Current status: {job.status.value}")

    filename = REPORT_FILES[report_type]
    path = UPLOADS_DIR / job_id / filename
    if not path.exists():
        raise HTTPException(404, f"Report not found: {filename}")

    return FileResponse(
        path,
        filename=filename,
        media_type="text/markdown",
    )
