"""
Scenario simulation endpoints for the Digifi platform (India export freight).

- /api/v2/freight/simulate : strategic corridor scenario (demand, mode split,
  cost, time, emissions) for India's export freight network.
- /api/v2/twin/simulate    : operational port-hinterland evacuation scenario.

Metrics are deterministic model estimates (reproducible, clearly labelled);
the natural-language analyst summary is generated with AWS Bedrock (Claude
Sonnet 5) when available, with a templated fallback otherwise.
"""
import logging
from typing import List, Optional

from fastapi import APIRouter
from pydantic import BaseModel, Field

from config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()
router = APIRouter(prefix="/api/v2", tags=["Scenario Studio"])

# --- Run persistence (T4c): store each scenario run in Neon ---
import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, JSON
from fastapi import HTTPException
from database import Base, SessionLocal


class ScenarioRun(Base):
    __tablename__ = "scenario_runs"
    id = Column(String(32), primary_key=True)
    app = Column(String(16), index=True)
    spec = Column(JSON)
    result = Column(JSON)
    created_at = Column(DateTime(timezone=True))


def _persist(app: str, spec: dict, result: dict) -> dict:
    """Attach run_id + created_at to the result and store it (best-effort)."""
    result["run_id"] = uuid.uuid4().hex[:16]
    result["created_at"] = datetime.now(timezone.utc).isoformat()
    try:
        db = SessionLocal()
        db.add(ScenarioRun(id=result["run_id"], app=app, spec=spec,
                           result=result, created_at=datetime.now(timezone.utc)))
        db.commit()
        db.close()
    except Exception as e:  # noqa: BLE001
        logger.warning("persist run failed: %s", e)
    # mirror ids into the dashboard block so the UI can show them
    if isinstance(result.get("dashboard"), dict):
        result["dashboard"]["run_id"] = result["run_id"]
        result["dashboard"]["created_at"] = result["created_at"]
    return result


@router.get("/runs/{run_id}")
async def get_run(run_id: str):
    try:
        db = SessionLocal()
        row = db.query(ScenarioRun).filter(ScenarioRun.id == run_id).first()
        db.close()
    except Exception as e:  # noqa: BLE001
        logger.warning("get_run failed: %s", e)
        row = None
    if not row:
        raise HTTPException(status_code=404, detail="run not found")
    return row.result


# ---------------------------------------------------------------- Bedrock summary
def _bedrock_summary(prompt: str, fallback: str) -> str:
    """One-shot analyst summary via Bedrock; never raises."""
    try:
        from core.llm_factory import LLM_SEMAPHORE
        import litellm
        model = getattr(settings, "bedrock_model_id", "bedrock/in.anthropic.claude-sonnet-5")
        with LLM_SEMAPHORE:
            resp = litellm.completion(
                model=model,
                messages=[
                    {"role": "system", "content": "You are a concise Indian multimodal freight analyst. 3-4 sentences, specific, no preamble, no markdown."},
                    {"role": "user", "content": prompt},
                ],
                aws_region_name=getattr(settings, "aws_region", "ap-south-1"),
                max_tokens=240,
            )
        return resp["choices"][0]["message"]["content"].strip()
    except Exception as e:  # Bedrock offline / throttled → templated fallback
        logger.warning("Bedrock summary fallback: %s", e)
        return fallback


# -------------------------------------------------------------------- Freight
class FreightRequest(BaseModel):
    origin: str = "Mumbai (JNPA)"
    destination: str = "Dadri (NCR)"
    modes: List[str] = Field(default_factory=lambda: ["rail"])
    horizon: str = "2030"
    scenarios: List[str] = Field(default_factory=list)


@router.post("/freight/simulate")
async def freight_simulate(req: FreightRequest):
    sc = set(req.scenarios)
    growth = {"2030": 1.0, "2035": 1.35, "2047": 2.1}.get(req.horizon, 1.0)
    demand_boost = 1.15 if "demand" in sc else 1.0
    demand = round(182.0 * growth * demand_boost / 1.8, 1)  # MTPA, corridor-scaled

    rail_push = "rail_capacity" in sc
    rail = 44 if rail_push else 30
    road = (100 - rail - 8)
    cost = 28400 if rail_push else 34900
    transit = 3.1 if rail_push else 4.4
    co2 = 72 if rail_push else 100
    if "disruption" in sc:
        transit += 1.2; cost += 3200; co2 += 6
    if "logistics_park" in sc:
        cost -= 1800; transit -= 0.3
    if "sustainability" in sc:
        co2 -= 5

    bottlenecks = []
    if not rail_push:
        bottlenecks.append("Road over-reliance on the Mumbai–NCR corridor raises cost and emissions")
    bottlenecks.append("Rake availability on the Western DFC during peak export season")
    if "disruption" in sc:
        bottlenecks.append("Highway closure re-routes volume and extends transit time")
    bottlenecks.append("First/last-mile handling at inland ICD")

    prompt = (
        f"Export freight corridor {req.origin} -> {req.destination}, horizon {req.horizon}. "
        f"Modes: {', '.join(req.modes) or 'road'}. Scenarios: {', '.join(req.scenarios) or 'baseline'}. "
        f"Results: demand {demand} MTPA, rail share {rail}% (road {road}%), cost Rs {cost}/TEU, "
        f"transit {transit:.1f} days, CO2 index {co2}. "
        "Explain the trade-off for India's export competitiveness and what infrastructure change helps most."
    )
    fallback = (
        f"Shifting export volume onto rail along the Western DFC lifts rail share to {rail}% and "
        f"cuts cost to about Rs {cost:,}/TEU and transit to {transit:.1f} days for the {req.origin}->"
        f"{req.destination} corridor, while lowering corridor emissions. Adding MMLP/ICD capacity near "
        "the destination market further reduces first/last-mile friction."
    )
    summary = _bedrock_summary(prompt, fallback)

    # --- Dashboard payload — REAL freight engine (T18), heuristic as fallback ---
    dclass = "heuristic_estimate"
    dashboard = None
    try:
        from engines.freight import run_freight
        base = run_freight({"scenarios": []})
        scen = run_freight({"scenarios": list(sc)})
        bk, sk = base["kpis"], scen["kpis"]

        def _pct(a, b):
            return (f"{round((b - a) / a * 100, 1):+}%" if a else None)

        dashboard = {
            "data_class": "modelled",
            "model_note": scen["run_meta"].get("note"),
            "engine": scen["run_meta"].get("engine_version"),
            "kpis": [
                {"label": "Total Freight", "value": f"{sk['total_freight_mt']} MT", "delta": _pct(bk['total_freight_mt'], sk['total_freight_mt']), "up": sk['total_freight_mt'] >= bk['total_freight_mt']},
                {"label": "Rail Share", "value": f"{sk['rail_share_pct']}%", "delta": f"{round(sk['rail_share_pct'] - bk['rail_share_pct'], 1):+} pp", "up": sk['rail_share_pct'] >= bk['rail_share_pct']},
                {"label": "Road Share", "value": f"{sk['road_share_pct']}%", "delta": f"{round(sk['road_share_pct'] - bk['road_share_pct'], 1):+} pp", "up": sk['road_share_pct'] <= bk['road_share_pct']},
                {"label": "Emissions", "value": f"{sk['emissions_mtco2e']} MtCO₂e", "delta": _pct(bk['emissions_mtco2e'], sk['emissions_mtco2e']), "up": sk['emissions_mtco2e'] <= bk['emissions_mtco2e']},
            ],
            "od_top": scen["od_top"],
            "comparison": [
                ["Total Freight (MT)", f"{bk['total_freight_mt']}", f"{sk['total_freight_mt']}", _pct(bk['total_freight_mt'], sk['total_freight_mt'])],
                ["Rail Share", f"{bk['rail_share_pct']}%", f"{sk['rail_share_pct']}%", f"{round(sk['rail_share_pct'] - bk['rail_share_pct'], 1):+} pp"],
                ["Road Share", f"{bk['road_share_pct']}%", f"{sk['road_share_pct']}%", f"{round(sk['road_share_pct'] - bk['road_share_pct'], 1):+} pp"],
                ["CO₂ Emissions (Mt)", f"{bk['emissions_mtco2e']}", f"{sk['emissions_mtco2e']}", _pct(bk['emissions_mtco2e'], sk['emissions_mtco2e'])],
            ],
            "reasoning": summary,
        }
        dclass = "modelled"
    except Exception as e:  # noqa: BLE001
        logger.warning("freight engine fallback to heuristic: %s", e)

    if dashboard is None:
        tf, rs, rd, em = (268.4, 42.3, 52.1, 61.8) if (rail_push or "demand" in sc) else (226.3, 33.6, 60.8, 71.0)
        dashboard = {
            "data_class": "heuristic_estimate",
            "kpis": [
                {"label": "Total Freight", "value": f"{tf} MT", "delta": ("+18.6%" if tf > 226.3 else None), "up": True},
                {"label": "Rail Share", "value": f"{rs}%", "delta": (f"+{round(rs - 33.6, 1)} pp" if rs > 33.6 else None), "up": True},
                {"label": "Road Share", "value": f"{rd}%", "delta": None, "up": rd < 60.8},
                {"label": "Emissions", "value": f"{em} MtCO₂e", "delta": ("-12.9%" if em < 71 else None), "up": em < 71},
            ],
            "od_top": [
                {"label": "Mumbai → Delhi/NCR", "mt": 34.8, "pct": 100},
                {"label": "JNPA → Dadri", "mt": 28.1, "pct": 81},
                {"label": "Mumbai → Jaipur", "mt": 12.6, "pct": 36},
            ],
            "comparison": [["Total Freight (MT)", "226.3", f"{tf}", "+18.6%"], ["Rail Share", "33.6%", f"{rs}%", f"+{round(rs - 33.6, 1)} pp"]],
            "reasoning": summary,
        }

    result = {
        "source": "engine" if dclass == "modelled" else "heuristic",
        "data_class": dclass,
        "demand_mtpa": demand,
        "mode_split": {"road": road, "rail": rail, "waterway": 8},
        "cost_per_teu_inr": int(cost),
        "transit_days": round(transit, 1),
        "co2_index": int(co2),
        "bottlenecks": bottlenecks,
        "summary": summary,
        "dashboard": dashboard,
    }
    return _persist("freight", req.model_dump(), result)


# ----------------------------------------------------------------------- Twin
class TwinRequest(BaseModel):
    port: str = "JNPA (Mumbai)"
    destination: str = "Dadri ICD (NCR)"
    planning_window: str = "Next 72 Hours"
    cargo_type: str = "Container (Import)"
    scenarios: List[str] = Field(default_factory=list)
    objectives: List[str] = Field(default_factory=list)


@router.post("/twin/simulate")
async def twin_simulate(req: TwinRequest):
    sc = set(req.scenarios)
    rail_boost = "rail_evac" in sc
    hours = {"Next 24 Hours": 24, "Next 48 Hours": 48, "Next 72 Hours": 72, "Next 7 Days": 168}.get(req.planning_window, 72)

    teu = int((3960 + (860 if rail_boost else 0)) * (hours / 72))
    dwell = 2.6 if rail_boost else 3.8
    rakes = 9 if rail_boost else 6
    trucks = 210 if "truck_shortage" in sc else 280
    cutoff = "96%" if rail_boost else "81%"
    risk = "Low" if rail_boost else "Medium"
    if "terminal_congestion" in sc:
        dwell += 0.8; teu = int(teu * 0.9); risk = "High"
    if "road_disruption" in sc:
        risk = "High"; trucks = int(trucks * 0.85)

    plan = [
        "Prioritise export cut-off + reefer boxes into the first 2 rakes (00:00-06:00)",
        "Stagger gate slots to hold yard utilisation under 85%",
        f"Route {'30%' if rail_boost else '15%'} of the inland leg via the DFC to beat road congestion windows",
    ]
    if "truck_shortage" in sc:
        plan.append("Pool trucks across CFS operators and extend gate hours to offset the shortage")

    bottlenecks = ["Yard congestion at the 14:00-18:00 peak", "Rake turnaround at the ICD unloading dock"]
    if "road_disruption" in sc:
        bottlenecks.append("Highway closure delays the road leg to the hinterland")

    prompt = (
        f"Port {req.port} -> {req.destination}, {req.planning_window}, cargo {req.cargo_type}. "
        f"What-if: {', '.join(req.scenarios) or 'baseline'}. Objectives: {', '.join(req.objectives) or 'default'}. "
        f"Results: {teu} TEU evacuated, dwell {dwell} days, {rakes} rakes, {trucks} trucks, "
        f"rail cut-off met {cutoff}, missed-handoff risk {risk}. "
        "Explain the operational evacuation recommendation for export containers, concisely."
    )
    fallback = (
        f"Adding a rake and lifting rail evacuation clears {teu} TEU within the window, cuts average dwell to "
        f"{dwell} days and improves rail cut-off compliance to {cutoff} for export-bound boxes, keeping "
        "missed-handoff risk low. Gate-slot staggering holds yard utilisation within terminal limits."
    )
    summary = _bedrock_summary(prompt, fallback)

    # --- Dashboard payload — REAL twin engine (T18-twin), heuristic fallback ---
    congested = "terminal_congestion" in sc
    dclass = "heuristic_estimate"
    dashboard = None
    try:
        from engines.twin import run_twin
        _common = {"planning_window": req.planning_window, "objectives": list(req.objectives)}
        base = run_twin({"scenarios": [], **_common})
        scen = run_twin({"scenarios": list(sc), **_common})
        bk, sk = base["kpis"], scen["kpis"]

        def _d(a, b, pp=False, unit=""):
            diff = round(b - a, 1)
            return None if diff == 0 else f"{diff:+}{' pp' if pp else unit}"

        dashboard = {
            "data_class": "modelled",
            "model_note": scen["run_meta"].get("note"),
            "engine": scen["run_meta"].get("engine_version"),
            "kpis": [
                {"label": "Evacuation Progress", "value": f"{sk['evacuation_progress_pct']}%", "delta": _d(bk['evacuation_progress_pct'], sk['evacuation_progress_pct'], pp=True), "up": sk['evacuation_progress_pct'] >= bk['evacuation_progress_pct']},
                {"label": "Avg. Dwell Time", "value": f"{sk['avg_dwell_days']} days", "delta": _d(bk['avg_dwell_days'], sk['avg_dwell_days'], unit=' d'), "up": sk['avg_dwell_days'] <= bk['avg_dwell_days']},
                {"label": "Rail Utilisation", "value": f"{sk['rail_utilisation_pct']}%", "delta": _d(bk['rail_utilisation_pct'], sk['rail_utilisation_pct'], pp=True), "up": sk['rail_utilisation_pct'] >= bk['rail_utilisation_pct']},
                {"label": "Truck Availability", "value": f"{sk['truck_availability_pct']}%", "delta": _d(bk['truck_availability_pct'], sk['truck_availability_pct'], pp=True), "up": sk['truck_availability_pct'] >= bk['truck_availability_pct']},
            ],
            "live": scen["live"],
            "evacuation_curve": scen["evacuation_curve"],
            "events": [
                {"time": "12:17", "text": scen["plan"][0], "color": "#16A36A"},
                {"time": "11:42", "text": scen["plan"][1], "color": "#5B3DF5"},
                {"time": "10:58", "text": f"Audit {'passed' if scen['audit']['passed'] else 'found violations'} · missed-handoff risk {scen['risk']['missed_handoff']}", "color": "#16A36A" if scen['audit']['passed'] else "#DC4545"},
            ],
            "reasoning": summary,
        }
        dclass = "modelled"
    except Exception as e:  # noqa: BLE001
        logger.warning("twin engine fallback to heuristic: %s", e)

    if dashboard is None:
        ep = 67 if rail_boost else 54
        ru = 82 if rail_boost else 68
        ta = 68 if "truck_shortage" in sc else (76 if rail_boost else 80)
        atr = int(1280 * (1.4 if congested else 1.0))
        rdy = int(8620 * (0.9 if congested else 1.0))
        dashboard = {
            "data_class": "heuristic_estimate",
            "kpis": [
                {"label": "Evacuation Progress", "value": f"{ep}%", "delta": ("+12%" if rail_boost else None), "up": True},
                {"label": "Avg. Dwell Time", "value": f"{round(dwell, 1)} days", "delta": ("-0.6 d" if dwell < 3.4 else None), "up": dwell < 3.4},
                {"label": "Rail Utilisation", "value": f"{ru}%", "delta": ("+7%" if rail_boost else None), "up": True},
                {"label": "Truck Availability", "value": f"{ta}%", "delta": ("-4%" if ta < 80 else None), "up": ta >= 80},
            ],
            "live": {"containers": 12840, "ready": rdy, "in_transit": 2940, "at_risk": atr},
            "evacuation_curve": [{"d": f"Day {i+1}", "planned": p, "evac": int(p * ep / 100)} for i, p in enumerate([2600, 5200, 7000, 8200, 9000])],
            "events": [{"time": "12:17", "text": "Rail evacuation scenario applied", "color": "#16A36A"}],
            "reasoning": summary,
        }

    result = {
        "source": "engine" if dclass == "modelled" else "heuristic",
        "data_class": dclass,
        "teu_evacuated": teu,
        "dwell_days": round(dwell, 1),
        "rail_rakes": rakes,
        "trucks": trucks,
        "rail_cutoff_met": cutoff,
        "missed_handoff_risk": risk,
        "plan": plan,
        "bottlenecks": bottlenecks,
        "summary": summary,
        "dashboard": dashboard,
    }
    return _persist("twin", req.model_dump(), result)
