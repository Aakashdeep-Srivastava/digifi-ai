"""India freight infrastructure registry + multimodal network + corridor presets.

This module is the single source of truth for the Freight Scenario Studio's
location picker, corridor presets and network-connectivity validation.

HONESTY / DATA-CLASS NOTES
--------------------------
- Facility NAMES, ENTITY TYPES, STATES and COORDINATES are public geographic /
  government-published facts (data_class = "reference"). Coordinates are
  approximate facility centroids for mapping only.
- Operational / project STATUS reflects the broad public position of each asset
  but is not continuously verified here (data_class = "reference"); MMLP project
  statuses in particular change — they are labelled per asset and must be
  reconciled against NHLML's published project list before any claim is made.
- The NETWORK LINKS (which facilities connect by road / rail / waterway, and
  their lengths) are ILLUSTRATIVE ASSUMPTIONS (data_class = "illustrative").
  They are NOT a survey of the real network. Connectivity results therefore say
  "modelled path exists", never "a direct operational service exists".
- NOTHING here invents freight volumes, truck counts or capacities. Those are
  user inputs in the studio; unknown values stay missing/assumed and are badged.

No proprietary figures are reproduced.
"""
from __future__ import annotations

from typing import Any, Optional

from engines.freight.model import build_graph, dijkstra

# --------------------------------------------------------------------------- types
# entity_type ∈ these seven classes (a port, an ICD, an MMLP, a railway terminal,
# an industrial cluster, a freight zone and an inland-waterway terminal are NOT
# interchangeable — each carries its own type, coordinates and connections).
PORT = "Major Port"
ICD = "ICD"
MMLP = "MMLP"
RAIL_TERMINAL = "Railway Terminal"
INDUSTRIAL = "Industrial Cluster"
FREIGHT_ZONE = "Freight Zone"
IWT = "Inland Waterway Terminal"

ENTITY_TYPES = [PORT, ICD, MMLP, RAIL_TERMINAL, INDUSTRIAL, FREIGHT_ZONE, IWT]

# status vocabulary (kept small + explicit so the UI can badge honestly)
OPERATIONAL = "Operational"
PARTIAL = "Partially Operational"
PROJECT = "Project / Proposed"


def _f(fid: str, name: str, etype: str, state: str, lat: float, lon: float,
       status: str, source: str, note: str = "") -> dict[str, Any]:
    return {
        "id": fid, "name": name, "entity_type": etype, "state": state,
        "lat": lat, "lon": lon, "status": status,
        "source": source, "note": note,
        "data_class": "reference",
    }


# --------------------------------------------------------------------------- facilities
# India's 12 major ports (Ministry of Ports, Shipping & Waterways published list).
_PORTS = [
    _f("JNPA", "JNPA / Nhava Sheva", PORT, "Maharashtra", 18.949, 72.951, OPERATIONAL, "MoPSW major-ports list", "Largest container gateway"),
    _f("MUMBAI", "Mumbai Port", PORT, "Maharashtra", 18.962, 72.844, OPERATIONAL, "MoPSW major-ports list"),
    _f("DEENDAYAL", "Deendayal / Kandla", PORT, "Gujarat", 23.016, 70.221, OPERATIONAL, "MoPSW major-ports list"),
    _f("MORMUGAO", "Mormugao", PORT, "Goa", 15.404, 73.802, OPERATIONAL, "MoPSW major-ports list"),
    _f("NEWMANGALORE", "New Mangalore", PORT, "Karnataka", 12.923, 74.805, OPERATIONAL, "MoPSW major-ports list"),
    _f("COCHIN", "Cochin", PORT, "Kerala", 9.966, 76.260, OPERATIONAL, "MoPSW major-ports list"),
    _f("CHENNAI", "Chennai Port", PORT, "Tamil Nadu", 13.103, 80.293, OPERATIONAL, "MoPSW major-ports list"),
    _f("KAMARAJAR", "Kamarajar / Ennore", PORT, "Tamil Nadu", 13.257, 80.337, OPERATIONAL, "MoPSW major-ports list"),
    _f("VOC", "V.O. Chidambaranar", PORT, "Tamil Nadu", 8.753, 78.206, OPERATIONAL, "MoPSW major-ports list"),
    _f("VIZAG", "Visakhapatnam", PORT, "Andhra Pradesh", 17.688, 83.280, OPERATIONAL, "MoPSW major-ports list"),
    _f("PARADIP", "Paradip Port", PORT, "Odisha", 20.316, 86.670, OPERATIONAL, "MoPSW major-ports list"),
    _f("KOLKATA", "Kolkata / Haldia", PORT, "West Bengal", 22.034, 88.089, OPERATIONAL, "MoPSW major-ports list"),
]

# Multimodal Logistics Parks (NHLML programme; statuses are project-dependent and
# must be reconciled against NHLML's published list — labelled individually).
_MMLPS = [
    _f("MMLP_NAGPUR", "Nagpur MMLP", MMLP, "Maharashtra", 21.146, 79.088, PROJECT, "NHLML MMLP programme"),
    _f("MMLP_JALNA", "Jalna MMLP", MMLP, "Maharashtra", 19.841, 75.886, OPERATIONAL, "NHLML MMLP programme", "Commercial operation started Jun 2026 (NHLML)"),
    _f("MMLP_BENGALURU", "Bengaluru MMLP", MMLP, "Karnataka", 13.090, 77.540, PROJECT, "NHLML MMLP programme"),
    _f("MMLP_CHENNAI", "Chennai MMLP", MMLP, "Tamil Nadu", 13.010, 80.080, PROJECT, "NHLML MMLP programme"),
    _f("MMLP_INDORE", "Indore MMLP", MMLP, "Madhya Pradesh", 22.720, 75.857, PROJECT, "NHLML MMLP programme"),
    _f("MMLP_HYDERABAD", "Hyderabad MMLP", MMLP, "Telangana", 17.385, 78.487, PROJECT, "NHLML MMLP programme"),
    _f("MMLP_JOGIGHOPA", "Jogighopa MMLP", MMLP, "Assam", 26.223, 90.573, PROJECT, "NHLML MMLP programme"),
    _f("MMLP_VARANASI", "Varanasi MMLP", MMLP, "Uttar Pradesh", 25.317, 83.013, PROJECT, "NHLML MMLP programme"),
    _f("MMLP_PUNE", "Pune MMLP", MMLP, "Maharashtra", 18.520, 73.856, PROJECT, "NHLML MMLP programme"),
]

# ICDs / railway freight terminals that anchor the main export corridors.
_ICDS = [
    _f("DADRI", "Dadri ICD (NCR)", ICD, "Uttar Pradesh", 28.561, 77.553, OPERATIONAL, "Concor / DFCCIL public info", "WDFC northern terminus (ICEGATE INDER6); WDFC complete end-to-end 31 Mar 2026"),
    _f("TUGHLAKABAD", "Tughlakabad ICD", ICD, "Delhi", 28.513, 77.270, OPERATIONAL, "Concor public info"),
    _f("LUDHIANA_ICD", "Ludhiana ICD (Dhandari Kalan)", ICD, "Punjab", 30.883, 75.920, OPERATIONAL, "Concor public info"),
    _f("JAIPUR_ICD", "Jaipur ICD (Kanakpura)", ICD, "Rajasthan", 26.930, 75.740, OPERATIONAL, "Concor public info"),
    _f("SABARMATI", "Ahmedabad ICD (Sabarmati)", RAIL_TERMINAL, "Gujarat", 23.078, 72.580, OPERATIONAL, "Indian Railways public info"),
    _f("WHITEFIELD", "Bengaluru (Whitefield) rail terminal", RAIL_TERMINAL, "Karnataka", 12.970, 77.750, OPERATIONAL, "Indian Railways public info"),
]

# Industrial clusters & freight zones (demand origins/destinations).
_CLUSTERS = [
    _f("NCR", "Delhi-NCR industrial region", FREIGHT_ZONE, "Delhi-NCR", 28.610, 77.230, OPERATIONAL, "Public industrial-geography data"),
    _f("AHMEDABAD_VADODARA", "Ahmedabad–Vadodara belt", INDUSTRIAL, "Gujarat", 22.800, 72.900, OPERATIONAL, "Public industrial-geography data"),
    _f("SURAT_BHARUCH", "Surat–Bharuch belt", INDUSTRIAL, "Gujarat", 21.450, 72.950, OPERATIONAL, "Public industrial-geography data"),
    _f("LUDHIANA", "Ludhiana industrial cluster", INDUSTRIAL, "Punjab", 30.901, 75.857, OPERATIONAL, "Public industrial-geography data"),
    _f("JAIPUR", "Jaipur industrial zone", INDUSTRIAL, "Rajasthan", 26.912, 75.787, OPERATIONAL, "Public industrial-geography data"),
    _f("PUNE", "Pune industrial cluster", INDUSTRIAL, "Maharashtra", 18.520, 73.856, OPERATIONAL, "Public industrial-geography data"),
    _f("COIMBATORE", "Coimbatore industrial cluster", INDUSTRIAL, "Tamil Nadu", 11.017, 76.958, OPERATIONAL, "Public industrial-geography data"),
    _f("HYDERABAD", "Hyderabad industrial zone", FREIGHT_ZONE, "Telangana", 17.385, 78.487, OPERATIONAL, "Public industrial-geography data"),
    _f("RAIPUR", "Raipur industrial cluster", INDUSTRIAL, "Chhattisgarh", 21.251, 81.630, OPERATIONAL, "Public industrial-geography data"),
    _f("BENGALURU", "Bengaluru industrial region", FREIGHT_ZONE, "Karnataka", 12.972, 77.594, OPERATIONAL, "Public industrial-geography data"),
    _f("NAGPUR", "Nagpur freight zone", FREIGHT_ZONE, "Maharashtra", 21.146, 79.088, OPERATIONAL, "Public industrial-geography data"),
]

# Inland waterway terminals (National Waterways).
_IWTS = [
    _f("IWT_VARANASI", "Varanasi IWT (NW-1)", IWT, "Uttar Pradesh", 25.317, 83.013, OPERATIONAL, "IWAI National Waterways", "National Waterway 1 (Ganga)"),
    _f("IWT_HALDIA", "Haldia IWT (NW-1)", IWT, "West Bengal", 22.034, 88.089, OPERATIONAL, "IWAI National Waterways", "National Waterway 1 (Ganga)"),
    _f("IWT_PANDU", "Pandu IWT (NW-2)", IWT, "Assam", 26.180, 91.700, OPERATIONAL, "IWAI National Waterways", "National Waterway 2 (Brahmaputra)"),
]

FACILITIES: list[dict[str, Any]] = _PORTS + _MMLPS + _ICDS + _CLUSTERS + _IWTS
BY_ID: dict[str, dict[str, Any]] = {f["id"]: f for f in FACILITIES}


# --------------------------------------------------------------------------- network
# ILLUSTRATIVE multimodal links (a, b, length_km). data_class = "illustrative".
# Lengths are approximate great-circle-ish road/rail distances, not surveyed.
_ROAD = [
    ("JNPA", "AHMEDABAD_VADODARA", 530.0), ("JNPA", "PUNE", 150.0), ("JNPA", "NAGPUR", 710.0),
    ("AHMEDABAD_VADODARA", "SURAT_BHARUCH", 130.0), ("AHMEDABAD_VADODARA", "DEENDAYAL", 330.0),
    ("AHMEDABAD_VADODARA", "SABARMATI", 25.0), ("AHMEDABAD_VADODARA", "JAIPUR", 660.0),
    ("DEENDAYAL", "AHMEDABAD_VADODARA", 330.0),
    ("JAIPUR", "JAIPUR_ICD", 12.0), ("JAIPUR", "NCR", 270.0), ("JAIPUR", "DADRI", 290.0),
    ("NCR", "DADRI", 50.0), ("NCR", "TUGHLAKABAD", 25.0), ("NCR", "LUDHIANA", 310.0),
    ("LUDHIANA", "LUDHIANA_ICD", 10.0),
    ("CHENNAI", "WHITEFIELD", 350.0), ("CHENNAI", "BENGALURU", 345.0), ("CHENNAI", "KAMARAJAR", 25.0),
    ("CHENNAI", "COIMBATORE", 510.0), ("BENGALURU", "MMLP_BENGALURU", 20.0),
    ("PARADIP", "RAIPUR", 540.0), ("RAIPUR", "NAGPUR", 290.0), ("NAGPUR", "MMLP_NAGPUR", 15.0),
    ("VIZAG", "RAIPUR", 540.0), ("HYDERABAD", "MMLP_HYDERABAD", 20.0), ("HYDERABAD", "NAGPUR", 500.0),
    ("IWT_VARANASI", "MMLP_VARANASI", 10.0), ("IWT_HALDIA", "KOLKATA", 60.0),
]
_RAIL = [
    ("JNPA", "AHMEDABAD_VADODARA", 540.0), ("AHMEDABAD_VADODARA", "SABARMATI", 25.0),
    ("AHMEDABAD_VADODARA", "JAIPUR_ICD", 630.0), ("DEENDAYAL", "SABARMATI", 300.0),
    ("JAIPUR_ICD", "DADRI", 300.0), ("DADRI", "TUGHLAKABAD", 40.0), ("DADRI", "LUDHIANA_ICD", 320.0),
    ("JNPA", "NAGPUR", 700.0), ("NAGPUR", "MMLP_NAGPUR", 15.0),
    ("CHENNAI", "WHITEFIELD", 360.0), ("WHITEFIELD", "MMLP_BENGALURU", 18.0),
    ("PARADIP", "RAIPUR", 560.0), ("RAIPUR", "NAGPUR", 300.0),
    ("VIZAG", "RAIPUR", 560.0),
]
_WATER = [
    ("IWT_VARANASI", "IWT_HALDIA", 1390.0),   # NW-1 Ganga
    ("IWT_HALDIA", "KOLKATA", 60.0),
    ("IWT_PANDU", "MMLP_JOGIGHOPA", 150.0),    # NW-2 Brahmaputra
]

NETWORK = {"road": _ROAD, "rail": _RAIL, "waterway": _WATER}
_GRAPHS = {mode: build_graph(links) for mode, links in NETWORK.items()}


def connectivity(origin_id: str, dest_id: str) -> dict[str, Any]:
    """Modelled multimodal connectivity between two facilities.

    Returns, per mode, whether a path EXISTS in the illustrative network graph
    and its modelled length (km). This asserts a *modelled* path only — never a
    claim that a direct operational service runs. Facilities absent from a mode's
    graph simply have no modelled path on that mode.
    """
    modes: dict[str, Any] = {}
    any_path = False
    for mode, graph in _GRAPHS.items():
        if origin_id not in graph or dest_id not in graph:
            modes[mode] = {"connected": False, "length_km": None,
                           "reason": "no modelled link at one or both facilities"}
            continue
        km, path = dijkstra(graph, origin_id, dest_id)
        ok = km != float("inf") and bool(path)
        any_path = any_path or ok
        modes[mode] = {
            "connected": ok,
            "length_km": round(km, 0) if ok else None,
            "hops": (len(path) - 1) if ok else None,
            "path": path if ok else [],
        }
    return {
        "origin": origin_id, "destination": dest_id,
        "any_path": any_path, "modes": modes,
        "data_class": "illustrative",
        "note": "Connectivity is computed on an illustrative network graph; a modelled "
                "path does not assert a direct operational road/rail/waterway service.",
    }


# --------------------------------------------------------------------------- presets
# Five corridor presets = proposed study areas (NOT a claim every pair has a
# direct operational rail/waterway link). The network engine establishes feasible
# paths before modelling.
PRESETS = [
    {"id": "western_export", "name": "Western export corridor",
     "origin": "JNPA", "destination": "DADRI",
     "question": "Road–rail modal shift on the Western DFC"},
    {"id": "gujarat_export", "name": "Gujarat export corridor",
     "origin": "DEENDAYAL", "destination": "AHMEDABAD_VADODARA",
     "question": "Port–hinterland connectivity"},
    {"id": "southern_industrial", "name": "Southern industrial corridor",
     "origin": "CHENNAI", "destination": "MMLP_BENGALURU",
     "question": "Road–rail logistics integration"},
    {"id": "eastern_freight", "name": "Eastern freight corridor",
     "origin": "PARADIP", "destination": "NAGPUR",
     "question": "Inland freight connectivity"},
    {"id": "northern_distribution", "name": "Northern distribution corridor",
     "origin": "NCR", "destination": "LUDHIANA",
     "question": "Industrial freight demand"},
]


def list_facilities(q: str = "", etype: str = "") -> list[dict[str, Any]]:
    """Searchable catalogue. `q` matches name/state/id; `etype` filters entity type."""
    ql = (q or "").strip().lower()
    out = []
    for f in FACILITIES:
        if etype and f["entity_type"] != etype:
            continue
        if ql and ql not in (f["name"] + " " + f["state"] + " " + f["id"]).lower():
            continue
        out.append(f)
    return out


def presets_resolved() -> list[dict[str, Any]]:
    """Presets with facility objects + a connectivity preview attached."""
    out = []
    for p in PRESETS:
        o, d = BY_ID.get(p["origin"]), BY_ID.get(p["destination"])
        out.append({
            **p,
            "origin_facility": o, "destination_facility": d,
            "connectivity": connectivity(p["origin"], p["destination"]) if o and d else None,
        })
    return out
