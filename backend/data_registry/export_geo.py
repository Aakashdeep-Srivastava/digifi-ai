"""Export destinations, corridor risk points and MSME origins for the
MSME → port → world export-journey simulator.

HONESTY
-------
- Destination ports and regions are public facts (data_class = "reference").
- Sea distances (nm) and sea transit days are APPROXIMATE illustrative figures
  (data_class = "illustrative") — real figures depend on routing, service and
  season; calibrate against a carrier schedule before any quote.
- Sea freight rates are illustrative placeholders, NOT live market rates.
- Corridor RISK POINTS are a heuristic risk layer (data_class = "heuristic_estimate");
  severities shift with the chosen scenario. They are not a live incident feed.

No proprietary or live-market figures are reproduced.
"""
from __future__ import annotations

from typing import Any

# --------------------------------------------------------------------- countries
# Approx sea distance (nautical miles) and transit (days) from JNPA (Nhava Sheva).
# `bearing` = compass degrees from JNPA toward the destination (for a map arrow).
def _c(name, iso, port, lat, lon, region, sea_nm, days, bearing):
    return {
        "name": name, "iso": iso, "port_of_entry": port, "lat": lat, "lon": lon,
        "region": region, "sea_nm": sea_nm, "sea_transit_days": days, "bearing": bearing,
        "data_class": "illustrative",
    }


COUNTRIES = [
    _c("United Arab Emirates", "AE", "Jebel Ali", 25.01, 55.06, "Middle East", 1000, 5, 285),
    _c("Saudi Arabia", "SA", "Jeddah", 21.49, 39.19, "Middle East", 1650, 7, 290),
    _c("Singapore", "SG", "Singapore", 1.26, 103.82, "SE Asia", 2400, 8, 110),
    _c("China", "CN", "Shanghai", 31.23, 121.47, "East Asia", 5000, 18, 95),
    _c("Japan", "JP", "Tokyo", 35.65, 139.77, "East Asia", 5500, 19, 80),
    _c("Germany", "DE", "Hamburg", 53.55, 9.99, "Europe", 6400, 22, 300),
    _c("Netherlands", "NL", "Rotterdam", 51.95, 4.14, "Europe", 6300, 21, 300),
    _c("United Kingdom", "GB", "Felixstowe", 51.96, 1.35, "Europe", 6200, 21, 302),
    _c("United States", "US", "New York", 40.67, -74.04, "North America", 8000, 26, 295),
    _c("South Africa", "ZA", "Durban", -29.87, 31.03, "Africa", 4000, 14, 230),
    _c("Kenya", "KE", "Mombasa", -4.04, 39.67, "Africa", 2700, 11, 250),
    _c("Australia", "AU", "Melbourne", -37.84, 144.95, "Oceania", 6200, 20, 130),
]
COUNTRY_BY_NAME = {c["name"]: c for c in COUNTRIES}


# --------------------------------------------------------------------- risk layer
# Corridor choke-points. `base` severity 1=low 2=medium 3=high; bumped by scenario.
# coords are [lon, lat] to match the map.
def _r(rid, label, lon, lat, base, cause, mitigation, trigger=None):
    return {"id": rid, "label": label, "lon": lon, "lat": lat, "base": base,
            "cause": cause, "mitigation": mitigation, "trigger": trigger}


RISK_POINTS = [
    _r("jnpa_cong", "JNPA port congestion", 72.95, 18.95, 2,
       "Peak-season yard & gate congestion at the gateway port",
       "Direct Port Delivery (DPD), off-dock CFS staging, gate-slot booking", trigger="port_congestion"),
    _r("nh48_acc", "NH-48 accident-prone segment (Surat–Vadodara)", 73.0, 21.3, 2,
       "High-traffic highway stretch prone to delays & road incidents",
       "Shift line-haul to the Western DFC; convoy scheduling off-peak", trigger="disruption"),
    _r("dfc_rake", "Western DFC rake constraint (Vadodara–Ahmedabad)", 72.9, 22.7, 1,
       "Rake availability limits rail evacuation at peak export cut-offs",
       "Add rake frequency; pre-stage at MMLP; coastal/ICD balancing", trigger="rail_capacity"),
    _r("ncr_last", "NCR last-mile congestion (Dadri/Tughlakabad)", 77.4, 28.5, 2,
       "First/last-mile road congestion around the NCR ICD cluster",
       "MMLP consolidation, night-time delivery windows, ICD load-balancing"),
    _r("nagpur_mmlp", "Nagpur MMLP interchange", 79.09, 21.15, 1,
       "Interchange dwell at the central MMLP for east–west balancing",
       "Pre-advice + slot management at the MMLP"),
]

SEV_LABEL = {1: "Low", 2: "Medium", 3: "High"}
SEV_COLOR = {1: "#16A36A", 2: "#E99A20", 3: "#DC4545"}


def risk_points(scenarios: set[str]) -> list[dict[str, Any]]:
    """Resolve the corridor risk layer for a scenario set (data_class heuristic)."""
    out = []
    for r in RISK_POINTS:
        sev = r["base"]
        if r["trigger"] and r["trigger"] in scenarios:
            sev = min(3, sev + 1)
        if "disruption" in scenarios and r["id"] == "nh48_acc":
            sev = 3
        out.append({
            "id": r["id"], "label": r["label"], "lon": r["lon"], "lat": r["lat"],
            "severity": sev, "severity_label": SEV_LABEL[sev], "color": SEV_COLOR[sev],
            "cause": r["cause"], "mitigation": r["mitigation"],
            "data_class": "heuristic_estimate",
        })
    return out
