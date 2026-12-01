"""Data registry: a Neon-backed `datasets` table seeded from the official source list."""
import logging
from datetime import datetime, timezone

from sqlalchemy import Column, Integer, String, DateTime, JSON

from database import Base, SessionLocal
from data_registry.sources import SOURCES

logger = logging.getLogger(__name__)


class Dataset(Base):
    __tablename__ = "datasets"
    n = Column(Integer, primary_key=True)
    name = Column(String(200))
    status = Column(String(32), index=True)   # Registered | Ingested | Validated
    meta = Column(JSON)
    updated_at = Column(DateTime(timezone=True))


def seed_if_empty():
    """Idempotently seed the datasets table from the source list."""
    try:
        db = SessionLocal()
        if db.query(Dataset).count() == 0:
            for s in SOURCES:
                db.add(Dataset(n=s["n"], name=s["name"], status=s["status"], meta=s,
                               updated_at=datetime.now(timezone.utc)))
            db.commit()
        db.close()
    except Exception as e:  # noqa: BLE001
        logger.warning("dataset seed failed: %s", e)


def list_datasets():
    """Return the registry (DB-backed; falls back to the static list)."""
    try:
        db = SessionLocal()
        rows = db.query(Dataset).order_by(Dataset.n).all()
        db.close()
        if rows:
            return [{**r.meta, "status": r.status} for r in rows]
    except Exception as e:  # noqa: BLE001
        logger.warning("list_datasets fallback to static: %s", e)
    return SOURCES


def summary():
    ds = list_datasets()
    by_status, by_priority = {}, {}
    for d in ds:
        by_status[d["status"]] = by_status.get(d["status"], 0) + 1
        by_priority[d["priority"]] = by_priority.get(d["priority"], 0) + 1
    return {"total": len(ds), "by_status": by_status, "by_priority": by_priority}
