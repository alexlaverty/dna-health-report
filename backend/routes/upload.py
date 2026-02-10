import re
from pathlib import Path

from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional

from config import UPLOADS_DIR, MAX_UPLOAD_SIZE
from jobs import create_job
from models import UploadResponse
from analysis import run_analysis_background

router = APIRouter()


@router.post("/upload", response_model=UploadResponse)
async def upload_genome(
    genome: UploadFile = File(...),
    subject_name: Optional[str] = Form(None),
):
    # Read file content
    content = await genome.read()

    if len(content) > MAX_UPLOAD_SIZE:
        raise HTTPException(400, "File too large. Maximum size is 25 MB.")

    if len(content) == 0:
        raise HTTPException(400, "File is empty.")

    # Basic validation: check first lines look like genome data
    try:
        text_sample = content[:4096].decode("utf-8", errors="ignore")
    except Exception:
        raise HTTPException(400, "File does not appear to be a valid text file.")

    lines = text_sample.strip().split("\n")
    data_lines = [l for l in lines if not l.startswith("#") and l.strip()]
    if len(data_lines) < 3:
        raise HTTPException(400, "File does not appear to contain genome data.")

    # Check that at least some lines look like genome format
    genome_pattern = re.compile(r"^(rs\d+|i\d+)\t")
    matches = sum(1 for l in data_lines[:20] if genome_pattern.match(l))
    if matches < 2:
        raise HTTPException(400, "File does not appear to be in 23andMe or AncestryDNA format.")

    # Create job and save file
    job = create_job(subject_name)
    job_dir = UPLOADS_DIR / job.id
    job_dir.mkdir(parents=True, exist_ok=True)

    genome_path = job_dir / "genome.txt"
    with open(genome_path, "wb") as f:
        f.write(content)

    # Start analysis in background
    run_analysis_background(job.id, genome_path, subject_name)

    return UploadResponse(job_id=job.id, status="pending")
