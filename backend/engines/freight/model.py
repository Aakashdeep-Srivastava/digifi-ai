"""Simplified, genuinely-computed India Western-DFC freight engine.

Classic 4-step transport model over six fixed zones:
  1. generation  -> production P_i / attraction A_j
  2. distribution -> doubly-constrained gravity OD matrix (IPF / Furness)
  3. mode_choice  -> road vs rail binary logit on generalised cost
  4. assignment   -> shortest path (hand-rolled Dijkstra) -> tonne-km per mode
  5. emissions    -> tonne-km x emission factor -> MtCO2e
  6. kpis         -> summary metrics + top OD pairs

Pure Python + numpy. Deterministic for a fixed spec (seed is recorded, not used
as a random source — there is no randomness in the model).
"""
from __future__ import annotations

import heapq
from typing import Any

import numpy as np

from engines.common.runs import canonical_hash, code_hash
from engines.freight import params as P


# --------------------------------------------------------------------------- graph
def build_graph(links: list[tuple[str, str, float]]) -> dict[str, list[tuple[str, float]]]:
    """Undirected adjacency list {node: [(neighbour, length_km), ...]}."""
    graph: dict[str, list[tuple[str, float]]] = {}
    for a, b, km in links:
        graph.setdefault(a, []).append((b, km))
        graph.setdefault(b, []).append((a, km))
    return graph


def dijkstra(graph: dict[str, list[tuple[str, float]]], src: str, dst: str) -> tuple[float, list[str]]:
    """Shortest path (length_km, [node,...]) from src to dst. Hand-rolled.

    Returns (inf, []) if dst is unreachable. Deterministic: ties are broken by
    the heap's (distance, node) ordering, node labels are unique strings.
    """
    dist = {src: 0.0}
    prev: dict[str, str] = {}
    visited: set[str] = set()
    pq: list[tuple[float, str]] = [(0.0, src)]
    while pq:
        d, u = heapq.heappop(pq)
        if u in visited:
            continue
        visited.add(u)
        if u == dst:
            break
        for v, w in graph.get(u, []):
            nd = d + w
            if nd < dist.get(v, float("inf")):
                dist[v] = nd
                prev[v] = u
                heapq.heappush(pq, (nd, v))
    if dst not in dist:
        return float("inf"), []
    path = [dst]
    while path[-1] != src:
        path.append(prev[path[-1]])
    path.reverse()
    return dist[dst], path


def _dist_matrix(zones: list[str], graph: dict) -> np.ndarray:
    """Zone-to-zone shortest-path distance matrix (km) via Dijkstra."""
    n = len(zones)
    m = np.zeros((n, n))
    for i, oi in enumerate(zones):
        for j, dj in enumerate(zones):
            if i == j:
                continue
            m[i, j] = dijkstra(graph, oi, dj)[0]
    return m


# --------------------------------------------------------------------------- step 1
def generation(scenarios: set[str]) -> tuple[np.ndarray, np.ndarray]:
    """Production P_i and attraction A_j (tonnes/year) per zone.

    econ_weight x base_scale, with JNPA seeded at a fixed EXIM volume. A is
    rescaled so sum(A) == sum(P) (required for a doubly-constrained gravity).
    """
    scale = P.DEMAND_SCALE if ("demand" in scenarios or "demand_change" in scenarios) else 1.0
    prod = np.array(
        [
            P.JNPA_EXIM_TONNES if z == "JNPA" else P.ECON_WEIGHT[z] * P.BASE_SCALE_TONNES
            for z in P.ZONES
        ]
    ) * scale
    attr = np.array(
        [
            P.JNPA_EXIM_TONNES if z == "JNPA" else P.ECON_WEIGHT[z] * P.BASE_SCALE_TONNES
            for z in P.ZONES
        ]
    ) * scale
    attr = attr * (prod.sum() / attr.sum())  # balance marginals
    return prod, attr


# --------------------------------------------------------------------------- step 2
def distribution(prod: np.ndarray, attr: np.ndarray, cost_matrix: np.ndarray, beta: float) -> np.ndarray:
    """Doubly-constrained gravity OD matrix solved by IPF / Furness.

    T_ij = a_i * P_i * b_j * A_j * f(c_ij), f(c)=exp(-beta*c). Intra-zonal
    friction is zeroed (no self-trips). Iterates balancing factors a_i, b_j
    until they converge (<= IPF_TOLERANCE) or IPF_MAX_ITERS is reached.
    """
    n = len(prod)
    friction = np.exp(-beta * cost_matrix)
    np.fill_diagonal(friction, 0.0)

    # Doubly-constrained balancing factors a_i, b_j (Wilson gravity):
    #   a_i = 1 / sum_j(b_j A_j f_ij),  b_j = 1 / sum_i(a_i P_i f_ij)
    #   T_ij = a_i P_i b_j A_j f_ij  =>  row sum == P_i, col sum == A_j.
    # Convergence is linear, so we iterate on the *relative* marginal error and
    # early-exit; the cap bounds work on pathological inputs.
    a = np.ones(n)
    b = np.ones(n)
    od = np.zeros((n, n))
    for _ in range(P.IPF_MAX_ITERS):
        a = 1.0 / np.maximum(friction @ (b * attr), 1e-30)
        b = 1.0 / np.maximum(friction.T @ (a * prod), 1e-30)
        od = (a * prod)[:, None] * (b * attr)[None, :] * friction
        row_err = np.max(np.abs(od.sum(axis=1) - prod) / np.maximum(prod, 1e-30))
        col_err = np.max(np.abs(od.sum(axis=0) - attr) / np.maximum(attr, 1e-30))
        if max(row_err, col_err) < P.IPF_TOLERANCE:
            break
    return od


# --------------------------------------------------------------------------- step 3
def _generalised_cost(road_km: np.ndarray, rail_km: np.ndarray, scenarios: set[str]) -> tuple[np.ndarray, np.ndarray]:
    """Per-OD generalised cost (INR/tonne) for road and rail, with scenario pivots."""
    road_cost_f = P.DISRUPTION_ROAD_FACTOR if "disruption" in scenarios else 1.0
    rail_gc_f = P.RAIL_CAPACITY_GC_FACTOR if "rail_capacity" in scenarios else 1.0

    gc_road = road_km * P.COST_PER_TKM_ROAD * road_cost_f + \
        P.VOT_INR_PER_TONNE_HR * (road_km / P.ROAD_SPEED_KMPH) * road_cost_f
    gc_rail = (rail_km * P.COST_PER_TKM_RAIL +
               P.VOT_INR_PER_TONNE_HR * (rail_km / P.RAIL_SPEED_KMPH) +
               P.RAIL_HANDLING_PENALTY_INR) * rail_gc_f

    if "sustainability" in scenarios:  # carbon price hits higher-EF road harder
        gc_road = gc_road + P.CARBON_PRICE_INR_PER_KG * P.EF_ROAD_KG_PER_TKM * road_km
        gc_rail = gc_rail + P.CARBON_PRICE_INR_PER_KG * P.EF_RAIL_KG_PER_TKM * rail_km

    if "logistics_park" in scenarios:  # cost relief on ODs touching the hub
        hub = P.ZONES.index(P.LOGISTICS_PARK_HUB)
        mask = np.zeros_like(gc_road)
        mask[hub, :] = 1.0
        mask[:, hub] = 1.0
        factor = np.where(mask > 0, P.LOGISTICS_PARK_GC_FACTOR, 1.0)
        gc_road = gc_road * factor
        gc_rail = gc_rail * factor
    return gc_road, gc_rail


def mode_choice(od: np.ndarray, road_km: np.ndarray, rail_km: np.ndarray, scenarios: set[str]):
    """Binary logit road/rail split of each OD cell on generalised cost."""
    gc_road, gc_rail = _generalised_cost(road_km, rail_km, scenarios)
    # P_rail = 1 / (1 + exp(theta*(GC_rail - GC_road)))   (lower GC -> higher share)
    p_rail = 1.0 / (1.0 + np.exp(P.LOGIT_THETA * (gc_rail - gc_road)))
    np.fill_diagonal(p_rail, 0.0)
    road_od = od * (1.0 - p_rail)
    rail_od = od * p_rail
    total = od.sum()
    shares = {
        "road": float(road_od.sum() / total * 100.0),
        "rail": float(rail_od.sum() / total * 100.0),
    }
    return road_od, rail_od, shares


# --------------------------------------------------------------------------- step 4
def assignment(road_od: np.ndarray, rail_od: np.ndarray, road_km: np.ndarray, rail_km: np.ndarray) -> dict[str, float]:
    """Accumulate tonne-km per mode over shortest paths (distances precomputed)."""
    return {
        "road": float((road_od * road_km).sum()),
        "rail": float((rail_od * rail_km).sum()),
    }


# --------------------------------------------------------------------------- step 5
def emissions(tkm_by_mode: dict[str, float]) -> float:
    """Tonne-km x emission factor -> MtCO2e."""
    kg = tkm_by_mode["road"] * P.EF_ROAD_KG_PER_TKM + tkm_by_mode["rail"] * P.EF_RAIL_KG_PER_TKM
    return kg / 1e9  # kg -> Mt


# --------------------------------------------------------------------------- step 6
def _od_top(od: np.ndarray, zones: list[str], k: int = 5) -> list[dict[str, Any]]:
    pairs = [
        (zones[i], zones[j], od[i, j])
        for i in range(len(zones)) for j in range(len(zones)) if i != j
    ]
    pairs.sort(key=lambda t: t[2], reverse=True)
    top = pairs[:k]
    peak = top[0][2] if top else 1.0
    return [
        {"label": f"{o} → {d}", "mt": round(t / 1e6, 2), "pct": int(round(t / peak * 100))}
        for o, d, t in top
    ]


# --------------------------------------------------------------------------- driver
def run_freight(spec: dict | None = None, seed: int = 42) -> dict:
    """Run the full 4-step freight model for a scenario spec.

    spec = {"scenarios": [<id>, ...]}; zero scenarios => stable baseline.
    """
    spec = spec or {}
    scenarios = set(spec.get("scenarios", []) or [])

    road_graph = build_graph(P.ROAD_LINKS)
    rail_graph = build_graph(P.RAIL_LINKS)
    road_km = _dist_matrix(P.ZONES, road_graph)
    rail_km = _dist_matrix(P.ZONES, rail_graph)
    cost_matrix = road_km * P.COST_PER_TKM_ROAD / 1000.0  # impedance in '000 INR-eq

    prod, attr = generation(scenarios)
    od = distribution(prod, attr, cost_matrix, P.BETA_GRAVITY)
    road_od, rail_od, shares = mode_choice(od, road_km, rail_km, scenarios)
    tkm = assignment(road_od, rail_od, road_km, rail_km)
    emis = emissions(tkm)

    total_mt = float(od.sum() / 1e6)
    kpis = {
        "total_freight_mt": round(total_mt, 2),
        "rail_share_pct": round(shares["rail"], 2),
        "road_share_pct": round(shares["road"], 2),
        "emissions_mtco2e": round(emis, 3),
    }

    return {
        "data_class": "modelled",
        "kpis": kpis,
        "mode_split": {"road": round(shares["road"], 2), "rail": round(shares["rail"], 2)},
        "od_top": _od_top(od, P.ZONES),
        "run_meta": {
            "seed": seed,
            "code_hash": code_hash(P.ENGINE_VERSION),
            "spec_hash": canonical_hash({"scenarios": sorted(scenarios)}),
            "engine_version": P.ENGINE_VERSION,
            "inputs_data_class": "partially_calibrated",
            "note": "Modal split calibrated to the observed national freight share (NITI Aayog "
                    "road~71/rail~18); modal unit costs are DPIIT ₹/tkm. Network lengths & demand "
                    "weights remain illustrative pending OD-level ingestion (T13/T15).",
        },
    }
