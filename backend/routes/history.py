from fastapi import APIRouter

from history import load_history
from models import HistoryEntry

router = APIRouter()


@router.get("/history", response_model=list[HistoryEntry])
def get_history():
    entries = load_history()
    entries.sort(key=lambda e: e.get("completed_at", ""), reverse=True)
    return entries
