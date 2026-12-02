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


def _set_review(run_id: str, status: str, note: str = ""):
    """Human-in-the-loop review (T21): store approve/reject on the run's JSON result.

    No schema change — review state lives inside `result.review`, so it survives the
    deep-link (`GET /runs/{id}`) and the dashboard reads it back.
    """
    from sqlalchemy.orm.attributes import flag_modified
    try:
        db = SessionLocal()
        row = db.query(ScenarioRun).filter(ScenarioRun.id == run_id).first()
        if not row:
            db.close()
            raise HTTPException(status_code=404, detail="run not found")
        result = dict(row.result or {})
        review = {"status": status, "note": note, "at": datetime.now(timezone.utc).isoformat(), "by": "operator"}
        result["review"] = review
        if isinstance(result.get("dashboard"), dict):
            result["dashboard"]["review"] = review
        row.result = result
        flag_modified(row, "result")
        db.commit()
        db.close()
        return {"ok": True, "run_id": run_id, "review": review}
    except HTTPException:
        raise
    except Exception as e:  # noqa: BLE001
        logger.warning("set_review failed: %s", e)
        raise HTTPException(status_code=500, detail="review update failed")


class ReviewRequest(BaseModel):
    note: Optional[str] = ""


@router.post("/runs/{run_id}/approve")
async def approve_run(run_id: str, req: ReviewRequest | None = None):
    """Approve a scenario run (human sign-off before it informs a decision)."""
    return _set_review(run_id, "approved", (req.note if req else "") or "")


@router.post("/runs/{run_id}/reject")
async def reject_run(run_id: str, req: ReviewRequest | None = None):
    """Reject a scenario run (flag it as not fit to act on)."""
    return _set_review(run_id, "rejected", (req.note if req else "") or "")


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
# Richer Freight Model Input spec. Every new field is OPTIONAL so the legacy
# payload {origin, destination, modes, horizon, scenarios} still validates.
class FreightDemand(BaseModel):
    commodity: Optional[str] = None
    unit: str = "tonnes"                 # "tonnes" | "TEU"
    annual_volume: Optional[float] = None  # user input — NEVER defaulted/fabricated
    baseline_year: str = "2024-25"
    growth_pct: Optional[float] = None     # annual demand growth assumption (%)
    data_source: Optional[str] = None      # provenance (required to pass validation)
    confidence: str = "assumed"            # observed | estimated | assumed


class RoadConfig(BaseModel):
    fleet_size: Optional[int] = None
    vehicle_category: Optional[str] = None     # LCV | HCV | Multi-axle
    payload_tonnes: Optional[float] = None
    fuel_type: Optional[str] = None            # Diesel | CNG | EV
    avg_speed_kmph: Optional[float] = None
    utilisation_pct: Optional[float] = None
    cost_per_km_inr: Optional[float] = None


class RailConfig(BaseModel):
    rake_capacity_teu: Optional[float] = None
    num_rakes: Optional[int] = None
    frequency_per_day: Optional[float] = None
    network_capacity_pct: Optional[float] = None
    terminal_handling_hrs: Optional[float] = None


class WaterwayConfig(BaseModel):
    waterway: Optional[str] = None             # e.g. NW-1
    vessel_capacity_teu: Optional[float] = None
    terminal_available: Optional[bool] = None
    navigability: Optional[str] = None         # year-round | seasonal | constrained


class ModelConfig(BaseModel):
    baseline_year: str = "2024-25"
    forecast_horizon: str = "2035"
    generation_model: str = "econ-weighted"
    distribution_model: str = "gravity-ipf"
    mode_choice_model: str = "binary-logit"
    assignment_method: str = "dijkstra-shortest-path"
    calibration_dataset: Optional[str] = None  # none ingested yet → data gap
    assumptions: Optional[str] = None


class Interventions(BaseModel):
    truck_fleet_delta_pct: Optional[float] = None
    rail_capacity_delta_pct: Optional[float] = None
    logistics_park_facility: Optional[str] = None     # facility id
    disruption_link: Optional[str] = None             # "A|B" facility ids
    commodity_demand_delta_pct: Optional[float] = None
    evaluate_sustainability: bool = False


class FreightRequest(BaseModel):
    origin: str = "Mumbai (JNPA)"
    destination: str = "Dadri (NCR)"
    modes: List[str] = Field(default_factory=lambda: ["rail"])
    horizon: str = "2030"
    scenarios: List[str] = Field(default_factory=list)
    # richer studio inputs (all optional / back-compatible)
    origin_id: Optional[str] = None
    destination_id: Optional[str] = None
    preset_id: Optional[str] = None
    demand: Optional[FreightDemand] = None
    road: Optional[RoadConfig] = None
    rail: Optional[RailConfig] = None
    waterway: Optional[WaterwayConfig] = None
    model: Optional[ModelConfig] = None
    interventions: Optional[Interventions] = None


def _check(cid, label, status, detail=""):
    return {"id": cid, "label": label, "status": status, "detail": detail}


def _validate_freight(req: "FreightRequest") -> dict:
    """Deterministic model-readiness checks. status ∈ pass|warn|fail.

    ok == no fail. The studio keeps Run disabled until ok is True. Warnings do
    NOT block (they flag assumed/estimated inputs honestly).
    """
    from data_registry.infrastructure import BY_ID, connectivity

    checks = []
    o_id = req.origin_id
    d_id = req.destination_id
    o, d = BY_ID.get(o_id or ""), BY_ID.get(d_id or "")

    # 1 — valid origin & destination
    if o and d and o_id != d_id:
        checks.append(_check("endpoints", "Valid origin & destination",
                             "pass", f"{o['name']} → {d['name']}"))
    elif o_id and o_id == d_id:
        checks.append(_check("endpoints", "Valid origin & destination",
                             "fail", "Origin and destination are the same facility"))
    else:
        checks.append(_check("endpoints", "Valid origin & destination",
                             "fail", "Select both an origin and destination facility from the registry"))

    # 2 — connected multimodal network (on the selected modes)
    conn = connectivity(o_id, d_id) if (o and d) else None
    sel_modes = req.modes or []
    if conn:
        connected_sel = [m for m in sel_modes if conn["modes"].get(m, {}).get("connected")]
        if connected_sel:
            lens = ", ".join(f"{m} {conn['modes'][m]['length_km']:.0f} km" for m in connected_sel)
            checks.append(_check("network", "Connected multimodal network", "pass",
                                 f"Modelled path on: {lens}"))
            unconnected = [m for m in sel_modes if m not in connected_sel]
            if unconnected:
                checks.append(_check("network_mode", "Selected mode connectivity", "warn",
                                     f"No modelled {', '.join(unconnected)} path between these facilities"))
        else:
            checks.append(_check("network", "Connected multimodal network", "fail",
                                 "No modelled path between these facilities on the selected mode(s)"))
    else:
        checks.append(_check("network", "Connected multimodal network", "fail",
                             "Connectivity cannot be established until both facilities are selected"))

    # 3 — mode configuration present
    if sel_modes:
        checks.append(_check("modes", "Transport mode selected", "pass", ", ".join(sel_modes)))
    else:
        checks.append(_check("modes", "Transport mode selected", "fail", "Select at least one transport mode"))

    dem = req.demand
    # 4 — freight volume & unit
    if dem and dem.annual_volume and dem.annual_volume > 0 and dem.unit in ("tonnes", "TEU"):
        checks.append(_check("volume", "Freight volume & unit", "pass",
                             f"{dem.annual_volume:,.0f} {dem.unit}/yr"))
    else:
        checks.append(_check("volume", "Freight volume & unit", "fail",
                             "Enter an annual freight volume and unit (tonnes or TEU)"))

    # 5 — commodity mapping
    if dem and dem.commodity:
        checks.append(_check("commodity", "Commodity mapping", "pass", dem.commodity))
    else:
        checks.append(_check("commodity", "Commodity mapping", "fail", "Select a commodity"))

    # 6 — dataset provenance
    if dem and dem.data_source:
        conf = dem.confidence or "assumed"
        checks.append(_check("provenance", "Dataset provenance", "pass" if conf == "observed" else "warn",
                             f"{dem.data_source} · {conf}"))
    else:
        checks.append(_check("provenance", "Dataset provenance", "fail",
                             "State the demand data source and confidence"))

    # 7 — capacity constraints (soft) — only when a mode needs them
    if "rail" in sel_modes and (not req.rail or not req.rail.num_rakes):
        checks.append(_check("rail_capacity", "Rail capacity configuration", "warn",
                             "Rake count not set — using assumed rail capacity"))
    if "road" in sel_modes and (not req.road or not req.road.fleet_size):
        checks.append(_check("road_capacity", "Road fleet configuration", "warn",
                             "Truck fleet not set — truck utilisation will be assumed"))

    # 8 — calibration dataset (honest data gap — none ingested yet)
    mdl = req.model
    if not (mdl and mdl.calibration_dataset):
        checks.append(_check("calibration", "Model calibration dataset", "warn",
                             "No calibration dataset ingested — outputs are uncalibrated (synthetic parameters)"))

    # 9 — scenario / intervention parameter validity
    iv = req.interventions
    if iv:
        bad = []
        if iv.logistics_park_facility and iv.logistics_park_facility not in BY_ID:
            bad.append("logistics-park facility not in registry")
        if iv.disruption_link and "|" not in (iv.disruption_link or ""):
            bad.append("disruption link must name two facilities")
        if bad:
            checks.append(_check("interventions", "Scenario parameters valid", "fail", "; ".join(bad)))
        else:
            checks.append(_check("interventions", "Scenario parameters valid", "pass", ""))

    ok = not any(c["status"] == "fail" for c in checks)
    return {"ok": ok, "checks": checks, "connectivity": conn}


@router.get("/freight/facilities")
async def freight_facilities(q: str = "", type: str = ""):
    """Searchable Indian freight infrastructure registry (reference data)."""
    from data_registry.infrastructure import list_facilities, ENTITY_TYPES
    items = list_facilities(q, type)
    return {"count": len(items), "entity_types": ENTITY_TYPES, "facilities": items,
            "data_class": "reference"}


@router.get("/freight/presets")
async def freight_presets():
    """Five corridor presets (proposed study areas) with connectivity preview."""
    from data_registry.infrastructure import presets_resolved
    return {"presets": presets_resolved()}


@router.post("/freight/validate")
async def freight_validate(req: FreightRequest):
    """Model-readiness validation. The studio gates Run on `ok`."""
    return _validate_freight(req)


@router.get("/freight/baseline")
async def freight_baseline():
    """Official observed freight baseline (JNPA / DFC / DPIIT / IR) with provenance."""
    from data_registry.seed_india import freight_baseline as fb
    return fb()


@router.get("/twin/baseline")
async def twin_baseline():
    """Official observed twin baseline (JNPA / LDB dwell / terminals) with provenance."""
    from data_registry.seed_india import twin_baseline as tb
    return tb()


@router.get("/freight/validation")
async def freight_validation():
    """Validation scorecard (T19): modelled baseline vs observed government figures."""
    def _verdict(delta_pp):
        a = abs(delta_pp)
        return ("Good", "#16A36A") if a <= 3 else ("Fair", "#E99A20") if a <= 8 else ("Off", "#DC4545")

    rows = []
    try:
        from engines.freight import run_freight
        k = run_freight({"scenarios": []})["kpis"]
        rail, road = k["rail_share_pct"], k["road_share_pct"]
        # Rail modal share vs NITI Aayog national (18%) and JNPA gateway (14.97%).
        for label, obs, src in [("Rail modal share (national)", 18.0, "NITI Aayog 2021 (via MoPSW)"),
                                ("Rail share (JNPA gateway)", 14.97, "JNPA Operating Performance FY25-26")]:
            d = round(rail - obs, 1); v, c = _verdict(d)
            rows.append({"metric": label, "modelled": f"{rail}%", "observed": f"{obs}%", "delta": f"{d:+} pp",
                         "verdict": v, "color": c, "source": src, "data_class": "govt_reported"})
        # Modal unit costs are set to DPIIT directly (calibration input, exact).
        for label, val in [("Road cost (₹/tkm)", 3.78), ("Rail cost (₹/tkm)", 1.96)]:
            rows.append({"metric": label, "modelled": f"₹{val}", "observed": f"₹{val}", "delta": "exact",
                         "verdict": "Calibrated", "color": "#5B3DF5", "source": "DPIIT–NCAER FY2023-24", "data_class": "govt_reported"})
        good = sum(1 for r in rows if r["verdict"] in ("Good", "Calibrated"))
        overall = "Validated" if good >= len(rows) - 1 else "Partially validated"
    except Exception as e:  # noqa: BLE001
        logger.warning("validation scorecard failed: %s", e)
        overall = "Unavailable"

    return {
        "overall": overall,
        "rows": rows,
        "note": ("The modal split is calibrated to the observed national freight share; modal unit costs "
                 "match DPIIT. Network lengths and OD demand remain illustrative — calibrating those "
                 "against ingested OD/counts (T15) is the next step. The model has no coastal/IWT mode, "
                 "so road share absorbs non-rail modes and is not directly comparable."),
        "data_class": "modelled",
    }


# ---------------------------------------------------------- MSME Export journey
import math


def _haversine_km(a_lon, a_lat, b_lon, b_lat):
    R = 6371.0
    p1, p2 = math.radians(a_lat), math.radians(b_lat)
    dphi = math.radians(b_lat - a_lat)
    dl = math.radians(b_lon - a_lon)
    h = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))


class ExportRequest(BaseModel):
    origin_id: Optional[str] = None            # MSME origin facility id
    commodity: str = "Containerised goods"
    unit: str = "TEU"                          # TEU | tonnes
    volume: float = 100.0                      # per-year shipment volume
    destination_country: str = "United Arab Emirates"
    gateway_port_id: str = "JNPA"
    modes: List[str] = Field(default_factory=lambda: ["road", "rail"])
    scenarios: List[str] = Field(default_factory=list)
    incoterm_pref: Optional[str] = None        # FOB | CFR | CIF


@router.get("/freight/countries")
async def freight_countries():
    """Export destination countries (reference ports; illustrative sea distances)."""
    from data_registry.export_geo import COUNTRIES
    return {"countries": COUNTRIES, "data_class": "illustrative"}


def _compute_export(req: "ExportRequest") -> dict:
    from data_registry.infrastructure import BY_ID, connectivity
    from data_registry.export_geo import COUNTRY_BY_NAME, risk_points

    sc = set(req.scenarios)
    origin = BY_ID.get(req.origin_id or "") or BY_ID.get("LUDHIANA")
    port = BY_ID.get(req.gateway_port_id) or BY_ID.get("JNPA")
    country = COUNTRY_BY_NAME.get(req.destination_country) or COUNTRY_BY_NAME["United Arab Emirates"]

    # tonnes (TEU→t factor is an explicit illustrative assumption)
    teu = req.volume if req.unit == "TEU" else req.volume / 14.0
    tonnes = req.volume * 14.0 if req.unit == "TEU" else req.volume

    # --- inland leg: MSME origin → gateway port ---
    conn = connectivity(origin["id"], port["id"]) if origin and port else None
    rail_ok = conn and "rail" in req.modes and conn["modes"]["rail"]["connected"]
    road_ok = conn and conn["modes"]["road"]["connected"]
    if rail_ok:
        inland_mode, inland_km = "rail", conn["modes"]["rail"]["length_km"]
        inland_rate, inland_speed, inland_ef = 1.96, 55.0, 0.022   # DPIIT rail ₹/tkm (govt_reported)
    elif road_ok:
        inland_mode, inland_km = "road", conn["modes"]["road"]["length_km"]
        inland_rate, inland_speed, inland_ef = 3.78, 40.0, 0.062   # DPIIT road ₹/tkm (govt_reported)
    else:
        inland_mode = "road"
        inland_km = round(_haversine_km(origin["lon"], origin["lat"], port["lon"], port["lat"]) * 1.3, 0)
        inland_rate, inland_speed, inland_ef = 3.78, 40.0, 0.062

    inland_cost = inland_km * inland_rate * tonnes
    inland_days = round(inland_km / inland_speed / 24.0 + 0.5, 1)      # + handling slack
    inland_emis = inland_km * tonnes * inland_ef / 1e6                  # tCO2e → kt? keep t

    # --- port handling (illustrative) ---
    port_handling = teu * 8000.0                                       # ₹/TEU illustrative
    port_days = 2.5 if "port_congestion" in sc else 1.5

    # --- sea leg (illustrative rates & distances) ---
    sea_nm = country["sea_nm"]
    sea_days = country["sea_transit_days"]
    sea_cost = teu * (sea_nm * 18.0 + 22000.0)                         # ₹/TEU illustrative
    sea_km = sea_nm * 1.852
    sea_emis = sea_km * tonnes * 0.016 / 1e6                           # low sea EF (illustrative)

    total_cost = inland_cost + port_handling + sea_cost
    total_days = round(inland_days + port_days + sea_days, 1)
    total_emis = round(inland_emis + sea_emis, 2)
    cost_per_teu = round(total_cost / max(teu, 1), 0)

    legs = [
        {"leg": "Inland", "from": origin["name"], "to": port["name"], "mode": inland_mode,
         "distance": f"{inland_km:.0f} km", "time": f"{inland_days} d", "cost_inr": round(inland_cost)},
        {"leg": "Port handling", "from": port["name"], "to": f"{port['name']} (vessel)", "mode": "port",
         "distance": "—", "time": f"{port_days} d", "cost_inr": round(port_handling)},
        {"leg": "Sea", "from": port["name"], "to": f"{country['port_of_entry']}, {country['name']}", "mode": "sea",
         "distance": f"{sea_nm:,} nm", "time": f"{sea_days} d", "cost_inr": round(sea_cost)},
    ]

    risks = [r for r in risk_points(sc)]
    incoterm = req.incoterm_pref or ("FOB")  # simplest for a first-time MSME exporter
    recommendations = [
        f"Ship on {inland_mode.upper()} to {port['name']} to minimise inland cost and emissions.",
        "Register IEC (DGFT) and file the Shipping Bill via ICEGATE; keep LUT for GST-free exports.",
        f"Quote {incoterm} {port['name']} first; move to CIF {country['port_of_entry']} once you can arrange sea freight.",
        "Consolidate volume at an MMLP/ICD to reach FCL economics and cut per-TEU cost.",
    ]
    if any(r["severity"] >= 3 for r in risks):
        recommendations.insert(1, "Build a 2-3 day buffer for the flagged high-risk segment and pre-book gate slots.")

    business_plan = {
        "data_class": "modelled",
        "summary_metrics": {
            "total_cost_inr": round(total_cost), "cost_per_teu_inr": cost_per_teu,
            "transit_days": total_days, "emissions_tco2e": total_emis,
            "inland_mode": inland_mode, "distance_total_km": round(inland_km + sea_km),
        },
        "legs": legs,
        "cost_breakdown": [
            ["Inland transport", round(inland_cost)],
            ["Port handling", round(port_handling)],
            ["Sea freight", round(sea_cost)],
            ["Total", round(total_cost)],
        ],
        "incoterm": incoterm,
        "incoterm_note": f"{incoterm} {port['name']} — the MSME delivers to the ship's rail; the buyer carries sea risk/cost.",
        "compliance": ["IEC (DGFT)", "GST LUT / refund", "Shipping Bill (ICEGATE)", "Certificate of Origin", "Commercial invoice & packing list"],
        "recommendations": recommendations,
        "risks": [{"label": r["label"], "severity": r["severity_label"], "mitigation": r["mitigation"]} for r in risks if r["severity"] >= 2][:4],
        "notes": "DPIIT ₹/tonne-km inland costs are government-reported; port handling, sea rates and sea distances are illustrative and must be recalibrated against a live carrier quote.",
    }

    return {
        "origin": {"id": origin["id"], "name": origin["name"], "lon": origin["lon"], "lat": origin["lat"], "state": origin.get("state")},
        "gateway": {"id": port["id"], "name": port["name"], "lon": port["lon"], "lat": port["lat"]},
        "destination": country,
        "teu": round(teu, 1), "tonnes": round(tonnes),
        "risk_points": risks,
        "business_plan": business_plan,
    }


@router.post("/freight/export")
async def freight_export(req: ExportRequest):
    """MSME → port → world export journey: route, cost, risks and a business plan."""
    res = _compute_export(req)
    bp = res["business_plan"]["summary_metrics"]
    prompt = (
        f"MSME exporter at {res['origin']['name']} shipping {req.commodity} ({res['teu']} TEU) to "
        f"{res['destination']['name']} via {res['gateway']['name']}. Plan: {bp['inland_mode']} inland, "
        f"total ₹{bp['total_cost_inr']:,} (₹{bp['cost_per_teu_inr']:,}/TEU), {bp['transit_days']} days, "
        f"incoterm {res['business_plan']['incoterm']}. "
        "Write a concise, practical export business-plan paragraph for a first-time Indian MSME exporter: "
        "route choice, cost levers, incoterm, key risk and the first compliance steps."
    )
    fallback = (
        f"For {res['origin']['name']} → {res['destination']['name']}, move {req.commodity} by "
        f"{bp['inland_mode']} to {res['gateway']['name']} (lowest inland cost/emissions), then export FOB. "
        f"Budget about ₹{bp['cost_per_teu_inr']:,}/TEU and {bp['transit_days']} days door-to-port-of-entry. "
        "First steps: register IEC with DGFT, file the Shipping Bill on ICEGATE, and keep a GST LUT. "
        "Consolidate volume at an MMLP to reach full-container economics; shift to CIF once you can arrange sea freight."
    )
    res["business_plan"]["narrative"] = _bedrock_summary(prompt, fallback)
    result = {"ok": True, "source": "modelled", "data_class": "modelled", **res}
    return _persist("export", req.model_dump(), result)


@router.post("/freight/simulate")
async def freight_simulate(req: FreightRequest):
    # Gate ONLY the rich studio payload — the dashboard's minimal default payload
    # (no demand / origin_id) stays back-compatible and renders the illustrative run.
    validation = None
    if req.demand is not None or req.origin_id:
        validation = _validate_freight(req)
        if not validation["ok"]:
            # Honest data gap — no fabricated result is returned.
            return {"ok": False, "data_class": "input_gap", "validation": validation,
                    "message": "Resolve the flagged inputs before running the freight model."}

    # Effective engine scenario set = legacy checkboxes + configurable interventions.
    sc = set(req.scenarios)
    iv = req.interventions
    if iv:
        if iv.rail_capacity_delta_pct:
            sc.add("rail_capacity")
        if iv.logistics_park_facility:
            sc.add("logistics_park")
        if iv.disruption_link:
            sc.add("disruption")
        if iv.commodity_demand_delta_pct:
            sc.add("demand")
        if iv.evaluate_sustainability:
            sc.add("sustainability")

    # Corridor risk/incident layer (heuristic; severity shifts with the scenario).
    from data_registry.export_geo import risk_points as _risk_points
    _risks = _risk_points(sc)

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
    studio = None
    try:
        from engines.freight import run_freight
        base = run_freight({"scenarios": []})
        scen = run_freight({"scenarios": list(sc)})
        bk, sk = base["kpis"], scen["kpis"]

        def _pct(a, b):
            return (f"{round((b - a) / a * 100, 1):+}%" if a else None)

        # ---- Studio enrichment (deterministic; computed from the engine + inputs) ----
        waterway_share = 0.0
        if req.waterway and "waterway" in (req.modes or []):
            waterway_share = 8.0  # placeholder modal allowance — labelled assumed
        road_share = max(sk["road_share_pct"] - waterway_share, 0.0)

        # truck utilisation — only when the road fleet AND demand are configured.
        truck_util = None
        truck_basis = "Road fleet or demand not configured — truck utilisation not computed."
        TRIPS_PER_TRUCK_YR = 300  # explicit illustrative assumption
        rd_cfg, dem_cfg = req.road, req.demand
        if rd_cfg and rd_cfg.fleet_size and rd_cfg.payload_tonnes and dem_cfg and dem_cfg.annual_volume:
            vol_t = dem_cfg.annual_volume * (14.0 if dem_cfg.unit == "TEU" else 1.0)  # TEU→t factor: assumed
            road_demand_t = vol_t * road_share / 100.0
            capacity_t = rd_cfg.fleet_size * rd_cfg.payload_tonnes * TRIPS_PER_TRUCK_YR
            if capacity_t > 0:
                truck_util = round(road_demand_t / capacity_t * 100.0, 1)
                teu_note = " (TEU→tonne factor 14 assumed)" if dem_cfg.unit == "TEU" else ""
                truck_basis = (f"{rd_cfg.fleet_size} trucks × {rd_cfg.payload_tonnes} t × "
                               f"{TRIPS_PER_TRUCK_YR} trips/yr (assumed){teu_note}")

        # link utilisation — relative corridor load from the modelled OD assignment.
        link_util = [{"link": o["label"], "utilisation_pct": o["pct"], "mt": o["mt"]}
                     for o in scen["od_top"]]

        studio = {
            "data_class": "modelled",
            "baseline_flow_mt": bk["total_freight_mt"],
            "scenario_flow_mt": sk["total_freight_mt"],
            "flow_delta_pct": _pct(bk["total_freight_mt"], sk["total_freight_mt"]),
            "mode_share": {"road": round(road_share, 1), "rail": sk["rail_share_pct"],
                           "waterway": round(waterway_share, 1)},
            "truck_utilisation_pct": truck_util,
            "truck_utilisation_basis": truck_basis,
            "link_utilisation": link_util,
            "transport_cost_per_teu_inr": int(cost),
            "travel_time_days": round(transit, 1),
            "emissions_mtco2e": sk["emissions_mtco2e"],
            "emissions_delta_pct": _pct(bk["emissions_mtco2e"], sk["emissions_mtco2e"]),
            "bottlenecks": bottlenecks,
            "sensitivity": [
                {"lever": "Rail share", "baseline": f"{bk['rail_share_pct']}%",
                 "scenario": f"{sk['rail_share_pct']}%",
                 "delta": f"{round(sk['rail_share_pct'] - bk['rail_share_pct'], 1):+} pp"},
                {"lever": "Total flow", "baseline": f"{bk['total_freight_mt']} MT",
                 "scenario": f"{sk['total_freight_mt']} MT",
                 "delta": _pct(bk['total_freight_mt'], sk['total_freight_mt'])},
                {"lever": "Emissions", "baseline": f"{bk['emissions_mtco2e']} Mt",
                 "scenario": f"{sk['emissions_mtco2e']} Mt",
                 "delta": _pct(bk['emissions_mtco2e'], sk['emissions_mtco2e'])},
            ],
            "uncertainty_note": ("Parameters are illustrative and uncalibrated (no observed OD/counts "
                                 "ingested yet); treat magnitudes as directional, ±10–20%."),
            "validation": validation,
        }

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
            "risk_points": _risks,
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
        "ok": True,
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
        "studio": studio,
        "validation": validation,
        "risk_points": _risks,
    }
    if isinstance(dashboard, dict) and "risk_points" not in dashboard:
        dashboard["risk_points"] = _risks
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
