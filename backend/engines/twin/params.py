"""
Digifi Twin engine parameters — port-hinterland evacuation (JNPA → Dadri ICD).

Every value here is an ILLUSTRATIVE ASSUMPTION (synthetic), not a real figure.
Calibrate against ULIP / Logistics Data Bank / IPA data in T16/T17 (see DATA_SOURCES.md).
"""

ENGINE_VERSION = "twin-0.1.0"

# Fleet / fixtures
TOTAL_CONTAINERS = 12840      # assumption (illustrative) — display total at the port
SAMPLE_CONTAINERS = 240       # assumption — size of the optimiser/plan working set
AVG_TEU = 1.6                 # assumption — avg TEU per box (mix of 20/40ft)

# Capacity (per hour unless noted)
GATE_THROUGHPUT_PH = 110      # assumption — gate moves/hour
TRUCKS = 280                  # assumption — available trucks in the window
TRUCK_MOVES_PH = 70           # assumption — truck gate-outs/hour at full availability
RAKES = 6                     # assumption — rail rakes in the window
RAKE_TEU = 90                 # assumption — TEU per rake
RAKE_LOADING_HOURS = 6        # assumption — hours to load+dispatch a rake
YARD_CAPACITY = 9000          # assumption — boxes the yard can hold

# Dwell / baselines
BASE_DWELL_DAYS = 3.6         # assumption — baseline avg dwell (LDB-style)
CUTOFF_HOURS = 30             # assumption — export rail cut-off window

# Scenario lever magnitudes (fractions)
RAIL_EVAC_BOOST = 0.20        # assumption — +20% rail capacity, +1 rake
TERMINAL_CONGESTION = 0.30    # assumption — -30% yard capacity
TRUCK_SHORTAGE = 0.25         # assumption — -25% trucks
ROAD_DISRUPTION_HOURS = 12    # assumption — hours of road-leg disruption

# Objective weights (used by the greedy optimiser score)
W = {"max_teu": 1.0, "min_dwell": 1.0, "rail_cutoff": 1.0, "min_cost": 0.4}
