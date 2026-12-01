"""Official India logistics seed dataset — JNPA–WDFC–Dadri pilot.

OBSERVED baseline figures compiled from official / government sources for the
Digifi Freight and Digifi Twin dashboards. Every indicator carries its own
provenance (source + url + period) and an honest data class:

    govt_reported  — published by a government / PSU / port authority (OFFICIAL)
    observed       — reported by reputable trade press citing the official source
    modelled       — DERIVED here by arithmetic on observed figures (formula given)
    heuristic_estimate — a labelled proxy that must be replaced
    not_found      — not located in an official/credible public source this pass

Retrieval date for all rows: 2026-12-01. These are reference/observed inputs; the
scenario engines remain illustrative/uncalibrated until OD-level data is ingested.
No proprietary figures are reproduced.
"""
from __future__ import annotations

from typing import Any

RETRIEVED = "2026-12-01"


def _i(metric: str, value: Any, unit: str, period: str, data_class: str,
       source: str, url: str = "", formula: str = "") -> dict[str, Any]:
    return {
        "metric": metric, "value": value, "unit": unit, "period": period,
        "data_class": data_class, "source": source, "url": url,
        "formula": formula, "retrieved": RETRIEVED,
    }


# ---------------------------------------------------------------- FREIGHT baseline
FREIGHT_BASELINE: list[dict[str, Any]] = [
    _i("JNPA cargo throughput", 102.01, "MT", "FY2025-26", "govt_reported",
       "PIB (MoPSW) / JNPA Operating Performance Profile",
       "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2249113"),
    _i("JNPA container throughput", 8173276, "TEU", "FY2025-26", "govt_reported",
       "JNPA Operating Performance Profile", "https://www.jnport.gov.in/page/operating-performance-profile"),
    _i("JNPA rail-evacuated containers", 1152381, "TEU on 6,531 rakes", "FY2025-26", "govt_reported",
       "JNPA Operating Performance Profile", "https://www.jnport.gov.in/page/operating-performance-profile"),
    _i("Rail share of JNPA gateway TEU", 14.97, "%", "FY2025-26", "modelled",
       "Derived from JNPA figures", "", "1,152,381 ÷ 7,696,291 gateway TEU"),
    _i("Indian Railways freight loading", 1670, "MT", "FY2025-26", "govt_reported",
       "PIB (Ministry of Railways)", "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2247768"),
    _i("All 12 major ports cargo", 915.17, "MT", "FY2025-26", "govt_reported",
       "PIB (MoPSW)", "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2249113"),
    _i("Logistics cost", 7.97, "% of GDP (₹24.01 lakh cr)", "FY2023-24", "govt_reported",
       "DPIIT–NCAER Assessment of Logistics Cost in India",
       "https://www.dpiit.gov.in/static/uploads/2025/09/7d467e0f4aee2362e4bf90b84b7a5332.pdf"),
    _i("Road freight cost", 3.78, "₹/tonne-km", "FY2023-24", "govt_reported",
       "DPIIT–NCAER", "https://www.dpiit.gov.in/static/uploads/2025/09/7d467e0f4aee2362e4bf90b84b7a5332.pdf"),
    _i("Rail freight cost", 1.96, "₹/tonne-km (excl. first/last mile)", "FY2023-24", "govt_reported",
       "DPIIT–NCAER", "https://www.dpiit.gov.in/static/uploads/2025/09/7d467e0f4aee2362e4bf90b84b7a5332.pdf"),
    _i("Waterways freight cost", 2.30, "₹/tonne-km", "FY2023-24", "govt_reported",
       "DPIIT–NCAER", "https://www.dpiit.gov.in/static/uploads/2025/09/7d467e0f4aee2362e4bf90b84b7a5332.pdf"),
    _i("National modal share (road / rail / IWT)", "71 / 18 / ~2", "%", "2021 basis", "govt_reported",
       "NITI Aayog (2021) via MoPSW/PIB", "https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2116158"),
    _i("Western DFC (JNPT–Dadri)", 1506, "km — complete end-to-end 31 Mar 2026", "2026", "govt_reported",
       "DFCCIL", "https://x.com/dfccil_india/status/2038939676158074953"),
    _i("DFC utilisation", "~392 of 480 (≈82%)", "trains/day", "Q1 FY2025-26", "observed",
       "DFCCIL via trade press", "https://railmarket.com/news/freight-rail/36220"),
    _i("Inland waterways cargo", 218, "MMT", "FY2025-26", "govt_reported",
       "MoPSW", "https://shipmin.gov.in/en/division/iwt-1"),
    _i("Top rail import OD routes (share of rail import volume)",
       "Vadodara 29 · Ratlam 28 · Wardha 18 · Bhopal 14 · Kota 11", "%", "Oct 2025", "govt_reported",
       "NLDSL Logistics Data Bank — JNPA", "https://www.jnport.gov.in/uploads/pdf/ia_report/119/LDB_Report_Oct_2025.pdf"),
    _i("Corridor-level OD freight tonnage", None, "", "—", "not_found",
       "Not published publicly; request via ULIP/GSTN or ITLA NTDR"),
    _i("Corridor freight CO₂", None, "", "—", "not_found",
       "Emission factors NOT FOUND; see DPIIT emission tool / NITI-RMI"),
]

# ---------------------------------------------------------------- TWIN baseline
TWIN_BASELINE: list[dict[str, Any]] = [
    _i("Import port dwell (overall)", 25.3, "hours (truck 23.2 / train 45.6)", "Oct 2025", "govt_reported",
       "NLDSL Logistics Data Bank — JNPA", "https://www.jnport.gov.in/uploads/pdf/ia_report/119/LDB_Report_Oct_2025.pdf"),
    _i("Export port dwell (overall)", 70.1, "hours", "Oct 2025", "govt_reported",
       "NLDSL Logistics Data Bank — JNPA", "https://www.jnport.gov.in/uploads/pdf/ia_report/119/LDB_Report_Oct_2025.pdf"),
    _i("Port → ICD transit (import)", 111.0, "hours", "Oct 2025", "govt_reported",
       "NLDSL Logistics Data Bank — JNPA", "https://www.jnport.gov.in/uploads/pdf/ia_report/119/LDB_Report_Oct_2025.pdf"),
    _i("Rail evacuation share (import / export)", "15 / 17", "%", "Oct 2025", "govt_reported",
       "NLDSL Logistics Data Bank — JNPA", "https://www.jnport.gov.in/uploads/pdf/ia_report/119/LDB_Report_Oct_2025.pdf"),
    _i("Container trains from JNPA", 17.9, "rakes/day", "FY2025-26", "modelled",
       "Derived from JNPA figures", "", "6,531 rakes ÷ 365"),
    _i("Average TEU per rake", 176, "TEU", "FY2025-26", "modelled",
       "Derived from JNPA figures", "", "1,152,381 ÷ 6,531"),
    _i("DFC design rake capacity", 360, "TEU/train", "2026", "govt_reported",
       "DFCCIL FAQ", "https://dfccil.com/images/uploads/img/FAQs_22_MI46.pdf"),
    _i("DFC rail utilisation", 82, "% (≈392 of 480 trains/day)", "Q1 FY2025-26", "modelled",
       "Derived from DFCCIL figures", "", "392 ÷ 480"),
    _i("Vessel pre-berth wait / turnaround / berth occupancy", "0.14 d / 1.71 d / 64.16%", "", "FY2025-26", "govt_reported",
       "JNPA Operating Performance Profile", "https://www.jnport.gov.in/page/operating-performance-profile"),
    _i("Daily container flow", 22393, "TEU/day", "FY2025-26", "modelled",
       "Derived from JNPA figures", "", "8,173,276 ÷ 365"),
    _i("Terminal throughput FY26 (BMCT/GTI/NSICT/NSIGT/NSFT/NSDT)",
       "2,686,974 / 2,232,493 / 1,303,384 / 1,083,951 / 837,121 / 29,353", "TEU", "FY2025-26", "govt_reported",
       "JNPA Operating Performance Profile", "https://www.jnport.gov.in/page/operating-performance-profile"),
    _i("At-risk proxy — train-bound imports dwelling >144 h (by terminal)",
       "NSFT 15 · NSIGT 16 · NSICT 10 · BMCT 8 · GTI 7", "%", "Oct 2025", "observed",
       "NLDSL Logistics Data Bank — JNPA (proxy for 'at risk')",
       "https://www.jnport.gov.in/uploads/pdf/ia_report/119/LDB_Report_Oct_2025.pdf"),
    _i("Truck availability at JNPA", None, "", "—", "not_found",
       "Not published; ULIP VAHAN/FASTag can supply for a fleet sample"),
    _i("Terminal gate count", None, "", "—", "not_found",
       "Not published by JNPA / terminal operators"),
]

HEADLINE_NOTE = (
    "Official baseline figures for the JNPA–WDFC–Dadri export pilot. Figures are observed "
    "or government-reported with provenance; some corridor-level fields (OD tonnage, freight "
    "CO₂, truck counts) are not published publicly and are shown as explicit data gaps. The "
    "scenario engines remain illustrative/uncalibrated until OD-level data is ingested."
)


def freight_baseline() -> dict[str, Any]:
    return {"retrieved": RETRIEVED, "note": HEADLINE_NOTE, "indicators": FREIGHT_BASELINE}


def twin_baseline() -> dict[str, Any]:
    return {"retrieved": RETRIEVED, "note": HEADLINE_NOTE, "indicators": TWIN_BASELINE}
