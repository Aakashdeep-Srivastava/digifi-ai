"""Parameter set for the simplified Western-DFC freight engine.

ALL figures below are ILLUSTRATIVE ASSUMPTIONS (data_class = assumption/synthetic).
They are chosen so the model behaves sensibly and tests are stable; they are NOT
measured values and must be calibrated against ingested data in T13/T14.

No real proprietary figures are reproduced here.
"""
from __future__ import annotations

ENGINE_VERSION = "freight-0.2.0"  # 0.2: modal split calibrated to NITI national share

# Six fixed corridor zones (India Western Dedicated Freight Corridor).
ZONES = ["JNPA", "DADRI", "JAIPUR", "AHMEDABAD", "VADODARA", "NAGPUR"]

# --- Trip generation -------------------------------------------------------
# Relative economic weight per zone -> drives production P_i and attraction A_j.
ECON_WEIGHT = {
    "JNPA": 1.00,       # assumption (illustrative) — calibrate in T13/T14 (gateway port)
    "DADRI": 0.90,      # assumption (illustrative) — calibrate in T13/T14 (NCR market/ICD)
    "JAIPUR": 0.50,     # assumption (illustrative) — calibrate in T13/T14
    "AHMEDABAD": 0.70,  # assumption (illustrative) — calibrate in T13/T14
    "VADODARA": 0.45,   # assumption (illustrative) — calibrate in T13/T14
    "NAGPUR": 0.40,     # assumption (illustrative) — calibrate in T13/T14
}
BASE_SCALE_TONNES = 20_000_000.0   # assumption (illustrative) — calibrate in T13/T14 (tonnes/yr per unit weight)
JNPA_EXIM_TONNES = 40_000_000.0    # assumption (illustrative) — calibrate in T13/T14 (fixed port EXIM seed)

# --- Network (link length_km) ----------------------------------------------
# Undirected multimodal graph. Road and rail (DFC) differ slightly in routing.
ROAD_LINKS = [  # (a, b, length_km)  — assumption (illustrative) — calibrate in T13/T14
    ("JNPA", "VADODARA", 420.0),
    ("VADODARA", "AHMEDABAD", 110.0),
    ("AHMEDABAD", "JAIPUR", 660.0),
    ("JAIPUR", "DADRI", 270.0),
    ("VADODARA", "NAGPUR", 640.0),
    ("NAGPUR", "DADRI", 1050.0),
    ("AHMEDABAD", "DADRI", 950.0),
    ("JNPA", "NAGPUR", 710.0),
]
RAIL_LINKS = [  # (a, b, length_km)  — assumption (illustrative) — calibrate in T13/T14
    ("JNPA", "VADODARA", 430.0),
    ("VADODARA", "AHMEDABAD", 100.0),
    ("AHMEDABAD", "JAIPUR", 630.0),
    ("JAIPUR", "DADRI", 290.0),
    ("VADODARA", "NAGPUR", 660.0),
    ("NAGPUR", "DADRI", 1000.0),
    ("AHMEDABAD", "DADRI", 920.0),
    ("JNPA", "NAGPUR", 700.0),
]

# --- Gravity distribution --------------------------------------------------
BETA_GRAVITY = 2.0        # assumption (illustrative) — calibrate in T13/T14 (impedance on cost in '000 km)
IPF_MAX_ITERS = 200       # assumption (illustrative) — calibrate in T13/T14 (cap; early-exits on convergence)
IPF_TOLERANCE = 1e-10     # assumption (illustrative) — calibrate in T13/T14 (relative marginal convergence)

# --- Mode choice (generalised cost + binary logit) -------------------------
# NOTE: observed national modal unit costs are DPIIT–NCAER FY2023-24 — road ₹3.78,
# rail ₹1.96, waterways ₹2.30 per tonne-km (shown, with provenance, in the Observed
# Baseline panel). They are NOT plugged in here: they are national averages that
# exclude rail first/last-mile, and dropping them into this uncalibrated corridor model
# drives an unrealistic ~80% rail share. Calibration needs real route distances + OD
# counts (seed dataset §19a / caveats) — tracked as T13/T14. Values below stay
# illustrative so the model behaves sensibly until then.
COST_PER_TKM_ROAD = 2.5   # assumption (illustrative) — calibrate in T13/T14 (INR per tonne-km)
COST_PER_TKM_RAIL = 1.4   # assumption (illustrative) — calibrate in T13/T14 (INR per tonne-km)
ROAD_SPEED_KMPH = 40.0    # assumption (illustrative) — calibrate in T13/T14
RAIL_SPEED_KMPH = 55.0    # assumption (illustrative) — calibrate in T13/T14
VOT_INR_PER_TONNE_HR = 3.0      # assumption (illustrative) — calibrate in T13/T14 (value of time)
# CALIBRATED (T14): the terminal/transfer + rake-availability + first/last-mile penalty is
# set so the baseline modal split lands near India's observed national freight share
# (NITI Aayog 2021 via MoPSW: road ~71% / rail ~18%). It stands in for rail's real-world
# disadvantages (rake availability, transfers, reliability) that a pure cost/time model misses.
RAIL_HANDLING_PENALTY_INR = 1450.0  # calibrated to NITI national modal share (road~71/rail~18)
LOGIT_THETA = 0.0025      # assumption (illustrative) — calibrate in T13/T14 (sensitivity on GC in INR/tonne)

# --- Emissions -------------------------------------------------------------
EF_ROAD_KG_PER_TKM = 0.062   # assumption (illustrative) — calibrate in T13/T14 (kg CO2e / tonne-km)
EF_RAIL_KG_PER_TKM = 0.022   # assumption (illustrative) — calibrate in T13/T14 (kg CO2e / tonne-km)

# --- Scenario pivots -------------------------------------------------------
RAIL_CAPACITY_GC_FACTOR = 0.82   # assumption (illustrative) — calibrate in T13/T14 (-18% rail GC)
DEMAND_SCALE = 1.15              # assumption (illustrative) — calibrate in T13/T14 (+15% P & A)
LOGISTICS_PARK_GC_FACTOR = 0.97  # assumption (illustrative) — calibrate in T13/T14 (-3% GC on affected OD)
LOGISTICS_PARK_HUB = "DADRI"     # assumption (illustrative) — calibrate in T13/T14 (affected node)
DISRUPTION_ROAD_FACTOR = 1.20    # assumption (illustrative) — calibrate in T13/T14 (+20% road cost/time)
CARBON_PRICE_INR_PER_KG = 4.0    # assumption (illustrative) — calibrate in T13/T14 (INR per kg CO2e)
