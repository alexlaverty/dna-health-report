import uuid
import threading
from enum import Enum
from dataclasses import dataclass, field
from datetime import datetime
from typing import Optional


class JobStatus(str, Enum):
    PENDING = "pending"
    PARSING_GENOME = "parsing_genome"
    LOADING_PHARMGKB = "loading_pharmgkb"
    ANALYZING_LIFESTYLE = "analyzing_lifestyle"
    SCANNING_CLINVAR = "scanning_clinvar"
    GENERATING_REPORTS = "generating_reports"
    COMPLETE = "complete"
    FAILED = "failed"


@dataclass
class Job:
    id: str
    subject_name: Optional[str] = None
    status: JobStatus = JobStatus.PENDING
    progress: float = 0.0
    step_detail: str = ""
    created_at: datetime = field(default_factory=datetime.now)
    completed_at: Optional[datetime] = None
    error: Optional[str] = None
    snp_count: int = 0


_jobs: dict[str, Job] = {}
_lock = threading.Lock()


def create_job(subject_name: Optional[str] = None) -> Job:
    job_id = str(uuid.uuid4())
    job = Job(id=job_id, subject_name=subject_name)
    with _lock:
        _jobs[job_id] = job
    return job


def get_job(job_id: str) -> Optional[Job]:
    return _jobs.get(job_id)


def register_job(job: Job):
    with _lock:
        _jobs[job.id] = job


def update_job(job_id: str, **kwargs):
    with _lock:
        job = _jobs.get(job_id)
        if job:
            for k, v in kwargs.items():
                setattr(job, k, v)
