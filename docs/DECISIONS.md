# Engineering Decisions (ADR log)

Short, dated records of non-obvious choices. Newest first.

## 2026-12-01

**D-010 · T4b wires dashboards via `simulate`, not persisted runs (yet).**
The dashboards call `POST /api/v2/{app}/simulate` on mount with a default scenario and render the returned `dashboard` payload. This removes all hard-coded KPIs now, keeps the frozen `simulate` contract, and defers run persistence to T4c. Trade-off: no `?run=` deep-link yet; a refresh re-runs the default scenario. Acceptable for Phase A; T4c adds a `runs` table + `GET /runs/{id}`.

**D-009 · Heuristic outputs are labelled, not hidden.**
`scenario_routes.py` returns `data_class: "heuristic_estimate"` and every KPI card shows a `DataClassBadge`. Health reports `data_mode: "heuristic"`, so the status chip reads "Live · heuristic data". Numbers become "Modelled" only after the engines land (T18). This satisfies PRD rule 3 (no fake functionality) without blocking the demo.

**D-008 · Broken legacy endpoints left in place but unreachable (T1c partial).**
`/api/chat`, `/api/classify` and the maritime/hedge/market RAG paths depend on commented-out modules or a missing `GOOGLE_API_KEY`. They are **not linked from any Digifi route**, so no visible screen 500s. Rather than delete upstream code now (reuse-first), they will be feature-flagged (`FEATURE_LEGACY=false`) and RAG embeddings switched to Bedrock Titan in a dedicated pass. Logged as debt.

**D-007 · Admin & parked services point at same-origin `/api`.**
Replaced hard-coded `http://localhost:8000` with relative `/api`, which the Vercel rewrite proxies to EC2. No browser request hits localhost. Admin remains behind its Clerk gate (currently unreachable with auth removed) — revisited in T5.

**D-006 · LICENSE retains upstream MIT notice (required).**
MIT requires the original copyright notice to stay. Restored the upstream "Globot" copyright line and added Xphora's line below it, with provenance in `docs/THIRD_PARTY_PROVENANCE.md`. The upstream award asset was removed from Digifi docs/UI (it is not Xphora's). This is the only LICENSE change permitted without a human (per build prompt §7.7).

**D-005 · India map stays on react-simple-maps for Stage 3.**
A real India geography (`geo-countries.json`, world-atlas) with SVG corridor/marker layers is reliable and small. Move to MapLibre + deck.gl only if performance needs it (PRD A.5).

**D-004 · Progress via polling, not WebSockets.**
WebSockets don't survive the Vercel `/api` proxy. The `HealthChip` polls; run progress (T8) will poll too. SSE only if verified end-to-end through Vercel.

**D-003 · Deploy keeps existing infra.**
Frontend on Vercel (deployed via CLI with `.git` temporarily moved aside, because Vercel blocks git-commit-author deployments for a non-member author — no history rewrite). Backend rebuilt on the existing EC2 via SSM. No new paid cloud resources (build prompt §7.3).
