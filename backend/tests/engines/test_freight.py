"""Deterministic unit tests for the simplified freight engine."""
import numpy as np
import pytest

from engines.freight import run_freight
from engines.freight import params as P
from engines.freight.model import (
    assignment,
    build_graph,
    dijkstra,
    distribution,
    generation,
    mode_choice,
    _dist_matrix,
)


@pytest.fixture
def baseline():
    return run_freight({"scenarios": []})


def test_ipf_marginals_match():
    """After distribution, row sums ~= P and col sums ~= A within 1e-6 (relative).

    Marginals are ~1e7 tonnes, so convergence is checked on relative error
    (1e-6 absolute on such magnitudes would demand machine precision).
    """
    prod, attr = generation(set())
    road_km = _dist_matrix(P.ZONES, build_graph(P.ROAD_LINKS))
    cost = road_km * P.COST_PER_TKM_ROAD / 1000.0
    od = distribution(prod, attr, cost, P.BETA_GRAVITY)
    assert np.allclose(od.sum(axis=1), prod, rtol=1e-6)
    assert np.allclose(od.sum(axis=0), attr, rtol=1e-6)


def test_baseline_deterministic(baseline):
    """Same spec twice -> identical KPIs."""
    again = run_freight({"scenarios": []})
    assert baseline["kpis"] == again["kpis"]
    assert baseline["mode_split"] == again["mode_split"]
    assert baseline["od_top"] == again["od_top"]


def test_rail_capacity_increases_rail_share(baseline):
    """rail_capacity scenario strictly raises rail share vs baseline."""
    rc = run_freight({"scenarios": ["rail_capacity"]})
    assert rc["kpis"]["rail_share_pct"] > baseline["kpis"]["rail_share_pct"]


def test_demand_scaling_increases_total(baseline):
    """demand scenario increases total freight vs baseline."""
    dm = run_freight({"scenarios": ["demand"]})
    assert dm["kpis"]["total_freight_mt"] > baseline["kpis"]["total_freight_mt"]
    # +15% applied to balanced marginals
    assert dm["kpis"]["total_freight_mt"] == pytest.approx(
        baseline["kpis"]["total_freight_mt"] * P.DEMAND_SCALE, rel=1e-3
    )


def test_shares_sum_to_100(baseline):
    """road_share + rail_share ~= 100 (binary split)."""
    k = baseline["kpis"]
    assert k["road_share_pct"] + k["rail_share_pct"] == pytest.approx(100.0, abs=0.1)


def test_dijkstra_known_graph():
    """Deterministic shortest path on a tiny known graph."""
    #   A --1-- B --2-- D
    #    \______4______/ (A-C 4, C-D 1)
    links = [("A", "B", 1.0), ("B", "D", 2.0), ("A", "C", 4.0), ("C", "D", 1.0)]
    g = build_graph(links)
    length, path = dijkstra(g, "A", "D")
    assert length == 3.0            # A->B->D (1+2) beats A->C->D (4+1=5)
    assert path == ["A", "B", "D"]


def test_sustainability_shifts_toward_rail(baseline):
    """Carbon price raises road GC relatively -> more rail share."""
    s = run_freight({"scenarios": ["sustainability"]})
    assert s["kpis"]["rail_share_pct"] > baseline["kpis"]["rail_share_pct"]


def test_return_shape(baseline):
    """Contract matches the dashboard/consumer expectation."""
    assert baseline["data_class"] == "modelled"
    assert set(baseline["kpis"]) == {
        "total_freight_mt", "rail_share_pct", "road_share_pct", "emissions_mtco2e",
    }
    assert set(baseline["mode_split"]) == {"road", "rail"}
    assert 1 <= len(baseline["od_top"]) <= 5
    assert set(baseline["od_top"][0]) == {"label", "mt", "pct"}
    assert "→" in baseline["od_top"][0]["label"]
    meta = baseline["run_meta"]
    assert meta["engine_version"] == P.ENGINE_VERSION
    assert meta["seed"] == 42
    assert meta["inputs_data_class"] == "assumption/synthetic"
    assert len(meta["code_hash"]) == 16 and len(meta["spec_hash"]) == 16
