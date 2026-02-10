import json

from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse

from config import UPLOADS_DIR
from jobs import get_job, JobStatus

router = APIRouter()


@router.get("/results/{job_id}")
async def get_results(job_id: str):
    job = get_job(job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    if job.status != JobStatus.COMPLETE:
        raise HTTPException(400, f"Analysis not complete. Current status: {job.status.value}")

    results_path = UPLOADS_DIR / job_id / "results.json"
    if not results_path.exists():
        raise HTTPException(404, "Results file not found")

    with open(results_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    return JSONResponse(content=data)
