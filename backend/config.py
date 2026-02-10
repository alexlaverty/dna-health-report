from pathlib import Path

PROJECT_ROOT = Path(__file__).parent.parent
SCRIPTS_DIR = PROJECT_ROOT / "scripts"
DATA_DIR = PROJECT_ROOT / "data"
UPLOADS_DIR = Path(__file__).parent / "uploads"

MAX_UPLOAD_SIZE = 25 * 1024 * 1024  # 25 MB
