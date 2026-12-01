# Data Sources Register — India Freight

**As of 1 Dec 2026, no source below is wired as a live feed.** The scenario-engine numbers remain **heuristic / illustrative** seeds (templated model estimates). This register is the **build spec**: it defines the 23 official India freight data sources we will wire in, what each feeds, where it surfaces, and its ingestion priority. Every row's status is **Registered** — no live ingestion pipeline has been built yet.

**Update (1 Dec 2026, CP5):** a curated **observed baseline** is now surfaced read-only — `backend/data_registry/seed_india.py`, served via `GET /api/v2/freight|twin/baseline` and the ObservedBaseline panel. It encodes published figures from sources #4 (DFCCIL), #8 (IPA/JNPA), #10 (LDB), DPIIT–NCAER and Indian Railways **with per-figure provenance and honest data classes** (govt_reported / observed / derived / **data-gap** for unpublished fields). This is a hand-curated snapshot, **not** a live feed, and does not change the engine (still illustrative/uncalibrated — see DECISIONS D-012). Live ingestion + engine calibration remains the P0 work (T13–T17).

Each row is a contract between a source and the product. "Feeds Freight" / "Feeds Twin" state which product consumes it; "Screen element(s)" names where it appears; "DB table(s)" names the target schema; "Data class" records provenance honesty (observed / govt_reported / derived / assumption / synthetic).

## The 23 sources

| # | Source | What we take | Access / format | Feeds Freight | Feeds Twin | Screen element(s) | DB table(s) | Refresh | Data class | Stage-3 priority | Status |
|---|--------|--------------|-----------------|---------------|------------|-------------------|-------------|---------|------------|------------------|--------|
| 1 | **ULIP** | LDB container tracking / FASTag / Vahan / FOIS / PCS events | Authenticated REST (approval + NDA) | Calibration | Live container / truck / rake (primary) | /twin Live Ops + Event Log, /freight Validate | `container_events`, `vehicles`, `datasets` | Live | observed (sandbox → synthetic) | P0 | Registered |
| 2 | **LGD** (Local Government Directory) | State / district / sub-district codes | Public CSV | Zoning | Facility → district | Study-area selector, zone tooltips | `zones` | Quarterly | govt_reported | P0 | Registered |
| 3 | **PM GatiShakti (UGI)** | Road / rail / MMLP / warehouse layers (+ OSM to fill, label derived) | Web GIS export | Network | Hinterland network | Map layers | `network_links`, `network_nodes` | Per release | govt_reported (+derived) | P0 | Registered |
| 4 | **DFCCIL** | Western / Eastern DFC route maps + station sequence | Public PDFs → GeoJSON | Rail links + capacity | Rail evacuation path | DFC cyan corridor | `network_links` (rail) | Annual | govt_reported (+assumption) | P0 | Registered |
| 5 | **ICEGATE / CBIC** | Location codes for ICD / CFS / ports / air | Public lists → geocode | Special zones | Facilities | Origin / Dest selectors, node markers | `facilities`, `zones` | Quarterly | govt_reported | P0 | Registered |
| 6 | **IHMCL ETC (FASTag)** | Monthly toll-plaza txns by vehicle class | Public reports | Calibration / GEH | Road congestion proxy | /freight validation GEH; map V/C | `plaza_counts`, `validation_runs` | Monthly | govt_reported | P0 | Registered |
| 7 | **GST Portal (e-way bills)** | Monthly state-wise counts & inter-state value | Public stats | Generation totals | — | Freight demand; Data page | `state_marginals` | Monthly | govt_reported | P0 | Registered |
| 8 | **IPA reports** | Container traffic & commodity cargo at major ports | Public PDF / Excel | Port EXIM flows | JNPA throughput baseline | Key results; port tooltips | `port_throughput` | Monthly | govt_reported | P0 | Registered |
| 9 | **MoPSW Transport Research Wing** | Monthly port cargo; Basic Port Stats | Public PDF / Excel | Port cross-check | Baseline | Validation (port ±5%) | `port_throughput` | Monthly / Annual | govt_reported | P1 | Registered |
| 10 | **Logistics Data Bank** | Container dwell & transit (port ↔ ICD) | Reports (+ via ULIP) | Generalised cost | Dwell / transit baseline | Avg Dwell KPI; Twin validation | `ldb_dwell_transit` | Monthly | govt_reported | P0 | Registered |
| 11 | **NICDC** | Industrial corridor / DMIC node maps | Public maps → GeoJSON | Future generators | — | Add Logistics Park options | `zones` (node) | Annual | govt_reported | P1 | Registered |
| 12 | **NHLML** | MMLP project list & status | Public list | Candidate projects | Destination facilities | Add Logistics Park picker | `facilities`, `candidates` | Quarterly | govt_reported | P1 | Registered |
| 13 | **Ministry of Textiles PM MITRA** | 7 park sites | Public list → geocode | Future generators | — | Scenario high-growth mfg | `zones` (node) | Annual | govt_reported | P2 | Registered |
| 14 | **SEZ India** | Operational / notified / approved SEZs | Public lists | Special generators | — | Generation inputs; map | `zones` (sez) | Quarterly | govt_reported | P2 | Registered |
| 15 | **DC-MSME CDP** | Cluster list | Public list → geocode | Generation proxy | — | Freight demand proxies | `district_proxies` | Annual | govt_reported | P2 | Registered |
| 16 | **MoRTH Annual / Yearbook** | NH length, capacity norms, fleet | Public PDF | Road capacity / fleet | Truck fleet assumptions | Parameter registry; Model tab | `parameters` | Annual | govt_reported | P1 | Registered |
| 17 | **PMGSY GeoSadak** | Rural / district roads | Public GIS | First / last-mile | Last-mile | Map (zoomed) | `network_links` (rural) | Annual | govt_reported | P2 | Registered |
| 18 | **IWAI National Waterways** | Declared NWs / stretches | Public list / maps | IWT links | — | Inland Waterway chip; map | `network_links` (iwt) | Annual | govt_reported | P1 | Registered |
| 19 | **IWAI CAR-D** | IWT cargo & terminal data | Public portal | IWT flows / calibration | — | Mode share (IWT) | `iwt_cargo` | Monthly | govt_reported | P2 | Registered |
| 20 | **AAI Traffic Statistics** | Airport-wise monthly / annual cargo | Public PDF / Excel | Air cargo (next) | Air complexes (next) | "Air cargo — Coming soon" | `air_cargo` | Monthly | govt_reported | P2 | Registered |
| 21 | **DGCIS EXIM Data Bank** | Trade by HS code & port | Public query | Value density ₹/t, HS → commodity, port-commodity EXIM | Import / export mix at JNPA | Commodity selector; Model tab | `commodities`, `hsn_crosswalk`, `exim_port_hs` | Monthly | govt_reported | P1 | Registered |
| 22 | **DPIIT Logistics Division** | LEADS, NLP, logistics cost studies | Public PDF | Cost params, policy RAG | — | Model params; Ask citations | `parameters`; knowledge base `policy_india` | Annual | govt_reported | P1 | Registered |
| 23 | **data.gov.in** | District economic proxies (pop, industry, GVA) | Open API / CSV | Generation regressors | — | Freight demand inputs | `district_proxies` | Varies | govt_reported | P1 | Registered |

## Non-official inputs (must be labelled)

These are allowed only when clearly labelled with the correct data class; they never masquerade as official figures:

- **OpenStreetMap** → `derived` (used to fill gaps in GatiShakti network layers; derived labels marked as such).
- **Published research** (e.g. NITI-RMI, World Bank) → `assumption` with an explicit citation.
- **Organiser simulated datasets** → `synthetic` (e.g. ULIP stand-in data until live access).

## Ingestion order

- **Week of 9 Dec:** #2 (LGD), #5 (ICEGATE/CBIC), #4 (DFCCIL), #3 (PM GatiShakti UGI) — study area, facilities, and network skeleton first.
- **Week of 16 Dec:** #7 (GST e-way bills), #8 (IPA), #6 (IHMCL ETC/FASTag), #10 (Logistics Data Bank) — demand generation, port throughput, and calibration counts.
- **Week of 23 Dec:** #21 (DGCIS EXIM), #23 (data.gov.in), #16 (MoRTH), #11 (NICDC), #12 (NHLML), #18 (IWAI National Waterways) — commodities/value density, regressors, parameters, and future generators.
- **Register-only (no ingestion yet):** #20 (AAI), #19 (IWAI CAR-D), #13 (PM MITRA), #14 (SEZ India), #15 (DC-MSME CDP), #17 (PMGSY GeoSadak), #9 (MoPSW TRW).
- **ULIP (#1):** build the connector **to spec now**; run on **synthetic** data until organiser-provided live access is granted.

---

*Until a source flips from **Registered** to ingested, any figure it is meant to feed remains heuristic/static and must be labelled accordingly in the UI and in `THIRD_PARTY_PROVENANCE.md`.*
