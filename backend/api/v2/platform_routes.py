"""
Platform-level endpoints: health/status for the honest status chip.
"""
import logging
from fastapi import APIRouter
from sqlalchemy import text

from config import get_settings
from database import engine
from data_registry.registry import seed_if_empty, list_datasets, summary

logger = logging.getLogger(__name__)
settings = get_settings()
router = APIRouter(prefix="/api/v2/platform", tags=["Platform"])

VERSION = "0.2.0"


@router.get("/datasets")
async def datasets():
    """The official India freight data-source register (T7). All 'Registered' until ingested."""
    seed_if_empty()
    return {"summary": summary(), "datasets": list_datasets()}


@router.get("/health")
async def health():
    """Reports DB + LLM provider so the UI can show a Live / Heuristic / Offline chip."""
    db_ok = False
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        db_ok = True
    except Exception as e:  # noqa: BLE001
        logger.warning("health: DB check failed: %s", e)

    provider = (getattr(settings, "llm_provider", "") or "").lower()
    # "live" = DB reachable and a real LLM provider configured; outputs are still
    # heuristic estimates until the engines land, which the UI badges separately.
    status = "live" if db_ok and provider == "bedrock" else ("degraded" if db_ok else "offline")
    return {
        "status": status,
        "db": db_ok,
        "llm": provider or "none",
        "data_mode": "heuristic",   # engines not yet wired; see PRD Phase C
        "version": VERSION,
    }
