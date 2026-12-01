"""
Digifi Twin engine — deterministic port-hinterland container evacuation model.
Pure Python + numpy. Computed (not a lookup); inputs are illustrative assumptions.
"""
from __future__ import annotations
import numpy as np

from engines.common.runs import code_hash, canonical_hash
from engines.twin import params as P

# Extra demand assumption for truck availability (demand > nominal fleet)
TRUCK_DEMAND = 350  # assumption (illustrative) — calibrate in T16/T17

# -------------------------------------------------------------- lifecycle ----
ALLOWED = {
    "expected": {"arrived"},
    "arrived": {"discharged"},
    "discharged": {"available"},
    "available": {"ready"},
    "ready": {"gate_out", "rail_loaded"},
    "gate_out": {"in_transit"},
    "rail_loaded": {"in_transit"},
    "in_transit": {"received"},
    "received": set(),
}


def transition(state: str, to: str) -> str:
    if to not in ALLOWED.get(state, set()):
        raise ValueError(f"invalid lifecycle transition: {state} -> {to}")
    return to


def replay(events):
    """events: list of (container_id, to_state) applied in order from 'expected'."""
    state = {}
    for cid, to in events:
        state[cid] = transition(state.get(cid, "expected"), to)
    return state


# --------------------------------------------------------------- capacity ----
def capacity(scenario):
    s = set(scenario)
    yard = P.YARD_CAPACITY * (1 - P.TERMINAL_CONGESTION) if "terminal_congestion" in s else P.YARD_CAPACITY
    trucks = P.TRUCKS * (1 - P.TRUCK_SHORTAGE) if "truck_shortage" in s else P.TRUCKS
    rakes = P.RAKES + (1 if "rail_evac" in s else 0)
    rake_teu = P.RAKE_TEU * (1 + P.RAIL_EVAC_BOOST) if "rail_evac" in s else P.RAKE_TEU
    return {
        "yard": max(0.0, yard),
        "trucks": max(0.0, trucks),
        "rakes": max(0, rakes),
        "rake_teu": max(0.0, rake_teu),
        "gate_ph": max(0.0, P.GATE_THROUGHPUT_PH),
        "truck_moves_ph": max(0.0, P.TRUCK_MOVES_PH * (trucks / P.TRUCKS)),
    }


# ------------------------------------------------------------- simulation ----
def simulate(cap, window_hours, scenario):
    """Aggregate discrete evacuation over the window (deterministic)."""
    s = set(scenario)
    target = int(P.TOTAL_CONTAINERS * min(1.0, window_hours / 72.0) * 0.72)  # ready-ish pool
    boxes_per_rake = cap["rake_teu"] / P.AVG_TEU

    # road leg (hourly, with optional disruption early in the window)
    road_total = 0.0
    for h in range(1, window_hours + 1):
        tmoves = cap["truck_moves_ph"]
        if "road_disruption" in s and h <= P.ROAD_DISRUPTION_HOURS:
            tmoves *= 0.4
        road_total += tmoves
    # rail leg: one rake completes every RAKE_LOADING_HOURS, capped by available rakes
    windows = window_hours // P.RAKE_LOADING_HOURS
    rakes_dispatched = int(min(cap["rakes"], windows))
    rail_cap_window = max(1.0, windows * boxes_per_rake)
    rail_total = rakes_dispatched * boxes_per_rake

    evac = min(float(target), road_total + rail_total)
    per_day = []
    days = max(1, window_hours // 24)
    for d in range(1, days + 1):
        frac = d / days
        per_day.append({"d": f"Day {d}", "planned": int(target * frac),
                        "evac": int(evac * frac ** 0.85)})

    dwell = P.BASE_DWELL_DAYS
    if "rail_evac" in s:
        dwell -= 0.8
    if "terminal_congestion" in s:
        dwell += 0.8

    return {
        "target": target, "evac": evac, "road_total": road_total, "rail_total": rail_total,
        "rail_cap_window": rail_cap_window, "rakes_dispatched": rakes_dispatched,
        "dwell": round(dwell, 1), "per_day": per_day,
    }


# -------------------------------------------------------------- optimiser ----
def generate_containers(n, seed=42):
    rng = np.random.default_rng(seed)
    out = []
    for i in range(n):
        size = int(rng.choice([20, 40], p=[0.4, 0.6]))
        out.append({
            "id": f"C{i:04d}",
            "teu": 1 if size == 20 else 2,
            "priority": int(rng.integers(1, 4)),           # 1..3 (3 = highest)
            "cutoff_h": float(rng.integers(8, P.CUTOFF_HOURS + 1)),
            "ready_h": float(rng.integers(0, 12)),
        })
    return out


def optimise(containers, cap, objectives):
    """Greedy, deterministic, capacity-constrained assignment. Zero violations on a feasible set."""
    rake_slots = int(cap["rakes"] * (cap["rake_teu"] / P.AVG_TEU))
    truck_slots = int(cap["trucks"])
    order = sorted(containers, key=lambda c: (-c["priority"], c["cutoff_h"] - c["ready_h"]))
    rail_used = road_used = 0
    assignments = []
    for c in order:
        slack = c["cutoff_h"] - c["ready_h"]
        # prefer rail for cut-off-critical boxes when rail slots remain
        if rail_used < rake_slots and slack <= P.CUTOFF_HOURS:
            assignments.append((c["id"], "rail")); rail_used += 1
        elif road_used < truck_slots:
            assignments.append((c["id"], "road")); road_used += 1
        # else: unassigned (deferred) — not a violation
    violations = []
    if rail_used > rake_slots:
        violations.append("rail capacity exceeded")
    if road_used > truck_slots:
        violations.append("truck capacity exceeded")
    return {"assignments": assignments, "rail_used": rail_used, "road_used": road_used,
            "rail_slots": rake_slots, "truck_slots": truck_slots, "violations": violations}


# ------------------------------------------------------------------ risk -----
def miss_prob(slack_h: float) -> float:
    """Missed-handoff probability — monotonic decreasing in slack."""
    return float(min(1.0, max(0.0, 0.6 - 0.02 * slack_h)))


def risk(containers):
    probs = [miss_prob(c["cutoff_h"] - c["ready_h"]) for c in containers]
    avg = float(np.mean(probs)) if probs else 0.0
    level = "High" if avg >= 0.4 else ("Medium" if avg >= 0.2 else "Low")
    return {"missed_handoff": level, "avg_prob": round(avg, 3)}


# ----------------------------------------------------------------- audit -----
def audit(cap, plan):
    v = []
    if plan["rail_used"] > plan["rail_slots"]:
        v.append(f"rail over capacity ({plan['rail_used']} > {plan['rail_slots']})")
    if plan["road_used"] > plan["truck_slots"]:
        v.append(f"truck over capacity ({plan['road_used']} > {plan['truck_slots']})")
    if cap["yard"] < 0 or cap["trucks"] < 0:
        v.append("negative capacity")
    return {"passed": len(v) == 0, "violations": v}


# ------------------------------------------------------------- orchestrate ---
def run_twin(spec: dict, seed: int = 42) -> dict:
    scenario = list(spec.get("scenarios", []))
    objectives = list(spec.get("objectives", []))
    wh = {"Next 24 Hours": 24, "Next 48 Hours": 48, "Next 72 Hours": 72, "Next 7 Days": 168}.get(
        spec.get("planning_window", "Next 72 Hours"), 72)

    cap = capacity(scenario)
    sim = simulate(cap, wh, scenario)
    containers = generate_containers(P.SAMPLE_CONTAINERS, seed)
    plan = optimise(containers, cap, objectives)
    rk = risk(containers)
    au = audit(cap, plan)

    congested = "terminal_congestion" in set(scenario)
    evac = sim["evac"]; target = sim["target"]
    progress = round(100 * evac / max(1, target), 1)
    rail_util = round(min(100.0, 100 * sim["rail_total"] / sim["rail_cap_window"]), 1)
    truck_avail = round(100 * cap["trucks"] / TRUCK_DEMAND, 1)
    teu = int(evac * P.AVG_TEU)
    ready = int(target * (0.9 if congested else 1.0))
    at_risk = int(max(0, target - evac) * (1.4 if congested else 1.0) * 0.3)

    return {
        "data_class": "modelled",
        "kpis": {
            "evacuation_progress_pct": progress,
            "avg_dwell_days": sim["dwell"],
            "rail_utilisation_pct": rail_util,
            "truck_availability_pct": truck_avail,
            "teu_evacuated": teu,
        },
        "live": {"containers": P.TOTAL_CONTAINERS, "ready": ready,
                 "in_transit": int(evac * 0.33), "at_risk": at_risk},
        "evacuation_curve": sim["per_day"],
        "plan": [
            f"Prioritise {plan['rail_used']} cut-off-critical boxes onto rail; {plan['road_used']} via road",
            "Stagger gate slots to hold yard utilisation within terminal capacity",
            f"{'Add a rake and lift rail evacuation' if 'rail_evac' in scenario else 'Hold the base rail plan'} for export cut-offs",
        ],
        "risk": rk,
        "audit": au,
        "run_meta": {
            "seed": seed,
            "code_hash": code_hash(f"{P.ENGINE_VERSION}"),
            "spec_hash": canonical_hash(spec),
            "engine_version": P.ENGINE_VERSION,
            "inputs_data_class": "assumption/synthetic",
            "note": "Illustrative parameters; not yet calibrated to ingested data (ULIP/LDB — T7).",
        },
    }
