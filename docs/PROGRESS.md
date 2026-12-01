# Digifi AI — Build Progress

## Checkpoint 5 (1 Dec 2026, later) — Freight Model Input Studio + official seed baseline
- **Freight Scenario Studio → Model Input Studio (DONE):** rebuilt `FreightStudio.tsx` into five validation-gated sections — (01) study corridor with a **searchable Indian infrastructure registry** (`data_registry/infrastructure.py`, 41 facilities: 12 major ports, MMLPs, ICDs, railway terminals, industrial clusters, freight zones, IWT; entity type / state / coordinates / status / source) + 5 corridor presets + per-mode **modelled connectivity** (road/rail/waterway, Dijkstra over an illustrative graph — never asserts a direct operational service); (02) freight demand; (03) transport configuration (applicable modes only); (04) model configuration; (05) configurable interventions.
- **New endpoints:** `GET /freight/facilities` (searchable), `GET /freight/presets`, `POST /freight/validate` (gates Run until inputs pass), plus richer deterministic `simulate` outputs (baseline-vs-scenario flow, mode share, truck/link utilisation, cost, time, emissions, bottlenecks, sensitivity) — or an **explicit input-gap** instead of a fabricated result. Math stays in the Python engine.
- **Official India seed baseline (DONE):** `data_registry/seed_india.py` encodes OBSERVED pilot figures (JNPA FY25-26, LDB dwell, DFC, DPIIT modal costs, IR, IWT) with provenance + honest data classes. Surfaced via `GET /freight|twin/baseline` and an **`ObservedBaseline`** panel on both studios and dashboards (badges: govt_reported / observed / derived / **data-gap**). Unpublished fields (corridor OD, freight CO₂, truck counts) shown as explicit gaps, not estimates. Facility statuses updated from the data (Jalna → Operational; Dadri → WDFC terminus). Engine left **illustrative/uncalibrated** on purpose — national ₹/tkm costs shown beside it, not forced in (would drive an unrealistic ~80% rail share; see D-012).
- **Bug fixes (DONE):** reload-on-stale-chunk guard in `App.jsx` (resolves "Failed to fetch dynamically imported module" on tabs left open across a redeploy); landing + dashboard dropdowns converted from hover-only/dead buttons to click-to-open with real navigation.
- **Deploy:** backend patched onto EC2 via SSM (`docker cp` + `docker restart`, no image rebuild, env preserved); frontend to Vercel. **Root cause of "nothing changed":** `digifi-ai.vercel.app` was a pinned alias stuck on an old deployment while deploys updated `digifi-xi.vercel.app`; re-aliased to the latest (see D-013). 17 engine tests pass; smoke + in-browser check clean (no console errors).

## Checkpoint 4 (1 Dec 2026, later)
- **T7 (data registry) DONE:** `backend/data_registry/` + `GET /api/v2/platform/datasets` (Neon-seeded `datasets` table, 23 official sources — 9 P0/8 P1/6 P2, all "Registered") + the **`/freight/data`** register page (feeds/priority/data-class/status, honest "0 ingested" banner).
- **T24 (CI) DONE & GREEN:** `.github/workflows/ci.yml` — engine pytest (17 tests), frontend build, and **gitleaks** secret scan all pass on every push to `main` (verified: 3/3 recent runs success). gitleaks clean ⇒ no secrets in history.
- **T10-lite (honesty):** agent cards now reflect the real run state (RUNNING while computing → DONE after a run → IDLE if offline) instead of a permanent fake "RUNNING".
- **`docs/DEMO_SCRIPT.md`** (7-min jury walkthrough per app) written.
- **State of play:** both products engine-backed & "Modelled"; data register live; CI green; landing + honesty layer done. Core platform is demo-complete and honest.
- **Remaining (large):** T13–T15 (ingest P0 data + calibrate freight), T16/T17 twin calibration, T20 (Monte Carlo + portfolio), T19 (validation scorecard), T21 (approve/reject), T22 (reports), T5 (auth-for-write), T10/T11-full (per-run agent runtime + Titan RAG).

## Checkpoint 3 (1 Dec 2026, later)
- **Twin engine (T16/T17/T18-twin) DONE:** `backend/engines/twin/` — deterministic container-lifecycle state machine + capacity model + hand-rolled discrete-event simulation + greedy capacity-constrained optimiser (zero violations) + missed-handoff risk + feasibility audit. **9 pytest tests pass** (17 total across both engines). Wired into `/twin` → **`data_class: "modelled"`** (source engine, `twin-0.1.0`), with baseline-vs-scenario deltas, live counts, evacuation curve, plan/audit event log. Inputs illustrative/synthetic (ULIP/LDB calibration = T7).
- **Both `/freight` and `/twin` are now Modelled** (computed engines) with honest "assumption/synthetic inputs" notes. No hard-coded KPIs remain on either dashboard.
- Landing page: new premium unified `LandingPage` at `/` (matches reference).
- **Next:** T7 (`/freight/data` registry page + ingestion), T5 (auth-for-write), T10/T11 (agent runtime + Titan embeddings), T19–T24 (validation, reports, CI).

## Checkpoint 2 (1 Dec 2026, later)
- **Done since C1:** T1 (untracked 23 Chroma vectordb files, gitignored — no history rewrite), **T4c** (runs persisted to Neon `scenario_runs`; `run_id` + `GET /api/v2/runs/{id}`; studios redirect to `/{app}?run=<id>`; dashboard shows run id + timestamp), **T4d** (code-split — main chunk **2.7 MB → 481 KB**, under 800 KB target), and **the real Freight engine** (Phase C, T12–T15 + T18-freight): a computed 4-step gravity + binary-logit + Dijkstra model (`backend/engines/freight/`) with **8 passing pytest tests**, wired into `/freight` → `data_class: "modelled"`, with a baseline-vs-scenario comparison. Plus live transport vehicle markers (train/truck/ship) on the map.
- **Honesty:** `/freight` is now **Modelled** (computed) but inputs are **illustrative/synthetic** (badge tooltip says so; calibration = T13/T14). `/twin` is still **Heuristic estimate** (twin engine = T16/T17, next).
- **Next:** T5/T5b (auth-for-write + wire Ask/Compare/Layers), Phase B T6 (Alembic), T7 (`/freight/data` registry page), T8 (jobs), then **Twin engine (T16/T17)**, T10/T11 (agent runtime + Titan embeddings), T19–T24.
- **Human (parallel, non-blocking):** gitleaks + key rotation (HA-1), archive old repo (HA-2) — see `docs/HUMAN_ACTIONS.md`.
- Smoke test: **ALL PASSED** on https://digifi-ai.vercel.app.

## Checkpoint 1 (1 Dec 2026)
- **Done:** D1–D6 (prior). Phase A: T0, T1b, T2, T3, T4, T4b. Docs: REUSE_MATRIX, DATA_SOURCES, THIRD_PARTY_PROVENANCE, smoke test.

---

## Phase A — status

### T0 — Licence & provenance ✅
- Files changed: `LICENSE` (restored upstream MIT copyright + Xphora line), `README.md` (Acknowledgements), `docs/THIRD_PARTY_PROVENANCE.md` (new). Removed `docs/assets/award-gemini3-grand-prize.png`. Removed `AzureBadges` from `DemoPage.tsx`.
- Verify: MIT notice present; no award/Azure claim in Digifi UI. ✅

### T1 — Hygiene & secrets 🟡
- `.gitignore` already hardened; confirmed `node_modules/`, `dist/`, `.vercel`, `.env*`, `__pycache__`, `scratchpad/` not tracked (`git ls-files` clean of these).
- **gitleaks not yet run over history.** Any key it finds must be rotated by a human (see HUMAN_ACTIONS). No cloud identifiers are committed in docs/code.

### T1b — Dead debug + Admin localhost ✅
- Removed 6 `127.0.0.1:7242/ingest` calls from `DemoPage.tsx`.
- Replaced hard-coded `http://localhost:8000` with same-origin `/api` in `AdminDashboard.tsx`, `AdminPage.jsx`, and parked services (`hedgeApi.ts`, `marketSentinel.ts`, `visualRiskApi.ts`).
- Verify: no active `localhost` request from the browser. ✅

### T1c — Hide broken legacy 🟡
- Identified (via audit): `core/chatbot.py`, `classifier.py`, `handoff_manager.py`, `services/llm_service.py`, `enhanced_knowledge_base.py` are commented-out dead code; `main.py` `/api/chat` + `/api/classify` wire to uninitialised globals → broken, **but not reachable from any Digifi screen** (not linked from `/platform`). No visible 500 on Digifi routes. Full feature-flag + Titan-embeddings switch tracked for next pass.

### T2 — Honest health chip ✅
- New `api/v2/platform_routes.py` → `GET /api/v2/platform/health` {status, db, llm, data_mode, version}. New `HealthChip` in `ProductDashboard.tsx` polls every 30 s → "System live" / "Live · heuristic data" / "Backend offline".
- Verify: health returns `{"status":"live","db":true,"llm":"bedrock","data_mode":"heuristic"}`. ✅

### T3 — Agent Reasoning Trace ✅
- Renamed "Chain-of-Thought" → "Agent Reasoning Trace" in `ProductDashboard.tsx`. The reasoning text is now the **live Bedrock summary** from the run (not hard-coded).

### T4 — Data-class badges ✅
- New `components/platform/DataClassBadge.tsx`. Dashboards show **Illustrative** while loading and **Heuristic estimate** once the run returns. Backend tags every payload `data_class: "heuristic_estimate"`.

### T4b — Wire dashboards to backend ✅ (MVP)
- `scenario_routes.py` extended: freight & twin simulate now return a full `dashboard` payload (KPIs, OD flows / comparison, live counts, evacuation curve, event log) + Bedrock `reasoning`.
- `FreightDashboard.tsx` / `TwinDashboard.tsx` rewritten to **fetch `/api/v2/{app}/simulate` on mount** and render KPIs, charts, live counts and reasoning from the response. **No hard-coded KPI remains** — placeholders show "—" until the run returns.
- Verify: smoke test confirms both simulate endpoints return `summary` + `dashboard`; KPIs `['268.4 MT','42.3%','52.1%','61.8 MtCO₂e']` come from the backend. ✅
- **Note (honest):** the numbers are still **heuristic** (not a calibrated engine — that's Phase C, T18) and badged as such. Studios do not yet persist runs / redirect with `?run=` — that is **T4c** (next). The dashboards currently load a default scenario rather than a specific `run_id`.

### T4c–T5b — ⬜ not started (next).
