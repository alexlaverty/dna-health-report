import json
import threading
from pathlib import Path

from config import UPLOADS_DIR

_HISTORY_PATH = UPLOADS_DIR / "history.json"
_lock = threading.Lock()


def load_history() -> list[dict]:
    if not _HISTORY_PATH.exists():
        return []
    with open(_HISTORY_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def append_history(entry: dict):
    with _lock:
        history = load_history()
        history.append(entry)
        _HISTORY_PATH.parent.mkdir(parents=True, exist_ok=True)
        with open(_HISTORY_PATH, "w", encoding="utf-8") as f:
            json.dump(history, f, indent=2, default=str)
