from fastapi import APIRouter, HTTPException

from jobs import get_job
from models import JobStatusResponse

router = APIRouter()


@router.get("/jobs/{job_id}", response_model=JobStatusResponse)
async def get_job_status(job_id: str):
    job = get_job(job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    return JobStatusResponse(
        id=job.id,
        status=job.status.value,
        progress=job.progress,
        step_detail=job.step_detail,
        snp_count=job.snp_count,
        error=job.error,
    )
