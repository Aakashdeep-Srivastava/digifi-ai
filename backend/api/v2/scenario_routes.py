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
    return {
        "source": "model",
        "demand_mtpa": demand,
        "mode_split": {"road": road, "rail": rail, "waterway": 8},
        "cost_per_teu_inr": int(cost),
        "transit_days": round(transit, 1),
        "co2_index": int(co2),
        "bottlenecks": bottlenecks,
        "summary": _bedrock_summary(prompt, fallback),
    }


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
    return {
        "source": "model",
        "teu_evacuated": teu,
        "dwell_days": round(dwell, 1),
        "rail_rakes": rakes,
        "trucks": trucks,
        "rail_cutoff_met": cutoff,
        "missed_handoff_risk": risk,
        "plan": plan,
        "bottlenecks": bottlenecks,
        "summary": _bedrock_summary(prompt, fallback),
    }
