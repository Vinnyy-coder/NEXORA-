import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")
DATA_DIR = Path(os.getenv("DATA_DIR", ROOT / "backend" / "data")).resolve()
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "")
SESSION_SECRET = os.getenv("SESSION_SECRET", "")
PRODUCTION = os.getenv("APP_ENV") == "production"

if PRODUCTION and (len(ADMIN_PASSWORD) < 16 or len(SESSION_SECRET) < 32 or not os.getenv("DATA_DIR")):
    raise RuntimeError("Production requires an admin password, a session secret, and a persistent DATA_DIR.")
