"""
Official India freight data sources (PRD 6.3). As of now: all "Registered" —
none ingested. All current engine numbers are illustrative/synthetic until these
are ingested and calibrated. This is the single source of truth for the
/freight/data register page and docs/DATA_SOURCES.md.
"""

# status ∈ {Registered, Ingested, Validated}
SOURCES = [
    {"n": 1, "name": "ULIP", "takes": "LDB container tracking, FASTag, Vahan, FOIS, PCS events", "feeds": "both", "priority": "P0", "data_class": "observed", "refresh": "Live", "status": "Registered", "access": "Authenticated REST (approval + NDA)"},
    {"n": 2, "name": "LGD (Local Government Directory)", "takes": "State/district/sub-district codes", "feeds": "both", "priority": "P0", "data_class": "govt_reported", "refresh": "Quarterly", "status": "Registered", "access": "Public CSV"},
    {"n": 3, "name": "PM GatiShakti (UGI)", "takes": "Road/rail/MMLP/warehouse layers (+OSM fill)", "feeds": "both", "priority": "P0", "data_class": "govt_reported", "refresh": "Per release", "status": "Registered", "access": "Web GIS export"},
    {"n": 4, "name": "DFCCIL", "takes": "Western/Eastern DFC route maps + station sequence", "feeds": "both", "priority": "P0", "data_class": "govt_reported", "refresh": "Annual", "status": "Registered", "access": "Public PDF → GeoJSON"},
    {"n": 5, "name": "ICEGATE / CBIC", "takes": "Location codes for ICD/CFS/ports/air", "feeds": "both", "priority": "P0", "data_class": "govt_reported", "refresh": "Quarterly", "status": "Registered", "access": "Public lists → geocode"},
    {"n": 6, "name": "IHMCL ETC (FASTag)", "takes": "Monthly toll-plaza transactions by vehicle class", "feeds": "both", "priority": "P0", "data_class": "govt_reported", "refresh": "Monthly", "status": "Registered", "access": "Public reports"},
    {"n": 7, "name": "GST Portal (e-way bills)", "takes": "Monthly state-wise counts & inter-state value", "feeds": "freight", "priority": "P0", "data_class": "govt_reported", "refresh": "Monthly", "status": "Registered", "access": "Public statistics"},
    {"n": 8, "name": "IPA (Indian Ports Association)", "takes": "Container traffic & commodity cargo at major ports", "feeds": "both", "priority": "P0", "data_class": "govt_reported", "refresh": "Monthly", "status": "Registered", "access": "Public PDF/Excel"},
    {"n": 9, "name": "MoPSW Transport Research Wing", "takes": "Monthly port cargo; Basic Port Statistics", "feeds": "both", "priority": "P1", "data_class": "govt_reported", "refresh": "Monthly/Annual", "status": "Registered", "access": "Public PDF/Excel"},
    {"n": 10, "name": "Logistics Data Bank (LDB)", "takes": "Container dwell & transit (port ↔ ICD)", "feeds": "both", "priority": "P0", "data_class": "govt_reported", "refresh": "Monthly", "status": "Registered", "access": "Reports (+ via ULIP)"},
    {"n": 11, "name": "NICDC", "takes": "Industrial corridor / DMIC node maps", "feeds": "freight", "priority": "P1", "data_class": "govt_reported", "refresh": "Annual", "status": "Registered", "access": "Public maps → GeoJSON"},
    {"n": 12, "name": "NHLML", "takes": "MMLP project list & status", "feeds": "both", "priority": "P1", "data_class": "govt_reported", "refresh": "Quarterly", "status": "Registered", "access": "Public list"},
    {"n": 13, "name": "Ministry of Textiles — PM MITRA", "takes": "7 PM MITRA park sites", "feeds": "freight", "priority": "P2", "data_class": "govt_reported", "refresh": "Annual", "status": "Registered", "access": "Public list → geocode"},
    {"n": 14, "name": "SEZ India", "takes": "Operational/notified/approved SEZs", "feeds": "freight", "priority": "P2", "data_class": "govt_reported", "refresh": "Quarterly", "status": "Registered", "access": "Public lists"},
    {"n": 15, "name": "DC-MSME CDP", "takes": "Cluster list", "feeds": "freight", "priority": "P2", "data_class": "govt_reported", "refresh": "Annual", "status": "Registered", "access": "Public list → geocode"},
    {"n": 16, "name": "MoRTH Annual / Yearbook", "takes": "NH length, capacity norms, fleet", "feeds": "both", "priority": "P1", "data_class": "govt_reported", "refresh": "Annual", "status": "Registered", "access": "Public PDF"},
    {"n": 17, "name": "PMGSY GeoSadak", "takes": "Rural / district road network", "feeds": "freight", "priority": "P2", "data_class": "govt_reported", "refresh": "Annual", "status": "Registered", "access": "Public GIS"},
    {"n": 18, "name": "IWAI — National Waterways", "takes": "Declared NWs / stretches", "feeds": "freight", "priority": "P1", "data_class": "govt_reported", "refresh": "Annual", "status": "Registered", "access": "Public list/maps"},
    {"n": 19, "name": "IWAI CAR-D", "takes": "IWT cargo & terminal data", "feeds": "freight", "priority": "P2", "data_class": "govt_reported", "refresh": "Monthly", "status": "Registered", "access": "Public portal"},
    {"n": 20, "name": "AAI — Traffic Statistics", "takes": "Airport-wise monthly/annual cargo", "feeds": "both", "priority": "P2", "data_class": "govt_reported", "refresh": "Monthly", "status": "Registered", "access": "Public PDF/Excel"},
    {"n": 21, "name": "DGCIS EXIM Data Bank", "takes": "Trade by HS code & port; value density ₹/t", "feeds": "both", "priority": "P1", "data_class": "govt_reported", "refresh": "Monthly", "status": "Registered", "access": "Public query"},
    {"n": 22, "name": "DPIIT — Logistics Division", "takes": "LEADS, NLP, logistics-cost studies", "feeds": "freight", "priority": "P1", "data_class": "govt_reported", "refresh": "Annual", "status": "Registered", "access": "Public PDF"},
    {"n": 23, "name": "data.gov.in", "takes": "District economic proxies (pop, industry, GVA)", "feeds": "freight", "priority": "P1", "data_class": "govt_reported", "refresh": "Varies", "status": "Registered", "access": "Open API/CSV"},
]
