# Digifi AI — Build Progress

## Checkpoint (1 Dec 2026)
- **Done:** D1–D6 (prior). Phase A: T0, T1b, T2, T3, T4, T4b. Docs: REUSE_MATRIX, DATA_SOURCES, THIRD_PARTY_PROVENANCE, smoke test.
- **In progress:** T1 (gitleaks pending — needs human for any rotation), T1c (legacy flag).
- **Next:** T4c (persist runs + `?run=`), T4d (code-split), T5/T5b (auth + wire controls), then Phase B (T6 Alembic, T7 data registry).
- **Blocked / human:** see `docs/HUMAN_ACTIONS.md`.
- Smoke test: **ALL PASSED** on https://digifi-ai.vercel.app.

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
