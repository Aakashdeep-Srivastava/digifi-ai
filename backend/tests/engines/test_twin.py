"""Deterministic tests for the Twin engine."""
import pytest

from engines.twin.model import (
    run_twin, transition, replay, capacity, optimise, audit, risk,
    miss_prob, generate_containers,
)


def test_lifecycle_invalid_and_replay():
    with pytest.raises(ValueError):
        transition("ready", "received")           # not an allowed transition
    with pytest.raises(ValueError):
        replay([("C1", "discharged")])             # must go expected->arrived first
    state = replay([("C1", "arrived"), ("C1", "discharged"), ("C1", "available")])
    assert state["C1"] == "available"


def test_capacity_never_negative():
    for sc in ([], ["terminal_congestion"], ["truck_shortage"], ["rail_evac", "truck_shortage"]):
        cap = capacity(sc)
        assert all(v >= 0 for v in cap.values())


def test_baseline_deterministic():
    a = run_twin({"scenarios": []})["kpis"]
    b = run_twin({"scenarios": []})["kpis"]
    assert a == b


def test_rail_evac_increases_evacuation():
    base = run_twin({"scenarios": []})["kpis"]
    rail = run_twin({"scenarios": ["rail_evac"]})["kpis"]
    assert rail["teu_evacuated"] > base["teu_evacuated"]
    assert rail["evacuation_progress_pct"] > base["evacuation_progress_pct"]


def test_truck_shortage_lowers_availability():
    base = run_twin({"scenarios": []})["kpis"]
    short = run_twin({"scenarios": ["truck_shortage"]})["kpis"]
    assert short["truck_availability_pct"] < base["truck_availability_pct"]


def test_optimiser_zero_violations():
    cap = capacity([])
    plan = optimise(generate_containers(240), cap, ["max_teu", "min_dwell"])
    assert plan["violations"] == []
    assert plan["rail_used"] <= plan["rail_slots"]
    assert plan["road_used"] <= plan["truck_slots"]


def test_audit_detects_planted_violation():
    cap = capacity([])
    bad = {"rail_used": 10 ** 6, "rail_slots": 10, "road_used": 0, "truck_slots": 100}
    rep = audit(cap, bad)
    assert rep["passed"] is False and rep["violations"]


def test_risk_monotonic_in_slack():
    assert miss_prob(4) >= miss_prob(12)        # less slack => not-lower risk
    assert miss_prob(0) >= miss_prob(30)


def test_return_shape():
    r = run_twin({"scenarios": ["rail_evac"], "planning_window": "Next 72 Hours"})
    for k in ("data_class", "kpis", "live", "evacuation_curve", "plan", "risk", "audit", "run_meta"):
        assert k in r
    assert r["data_class"] == "modelled"
    assert len(r["evacuation_curve"]) == 3  # 72h -> 3 days
