from pydantic import BaseModel
from typing import Optional


class JobStatusResponse(BaseModel):
    id: str
    status: str
    progress: float
    step_detail: str
    snp_count: int
    error: Optional[str] = None


class UploadResponse(BaseModel):
    job_id: str
    status: str


class HistoryEntry(BaseModel):
    job_id: str
    subject_name: Optional[str] = None
    created_at: str
    completed_at: str
    snp_count: int
