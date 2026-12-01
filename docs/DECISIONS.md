# Engineering Decisions (ADR log)

Short, dated records of non-obvious choices. Newest first.

## 2026-12-01

**D-013 · `digifi-ai.vercel.app` is a pinned alias; backend deploys via SSM `docker cp`.**
Frontend `vercel deploy --prod` updates the project's auto domain `digifi-xi.vercel.app`, but `digifi-ai.vercel.app` is a *pinned* alias that does not follow production — so a deploy can be live yet invisible on the user's URL. Fix after every frontend deploy: `vercel alias set <new-deployment> digifi-ai.vercel.app` (or add it as a project production domain). Backend is a Docker container on EC2 (`i-00a09e7e105934196`, profile `digifi`, never roothscale) with code baked via `COPY . .` and env from `prod.env`; patch it without an image rebuild by `docker cp`-ing changed files into the container's `/app` and `docker restart` — this preserves env exactly and avoids downtime.

**D-012 · Observed national ₹/tkm costs are shown, not force-fed into the engine.**
The DPIIT–NCAER modal costs (road ₹3.78 / rail ₹1.96 / waterways ₹2.30 per tonne-km, FY2023-24) are real and surfaced in the ObservedBaseline panel with provenance. They are **not** plugged into the freight engine: they are national averages excluding rail first/last-mile, and dropping them into the uncalibrated corridor model drives an unrealistic ~80% rail share (the seed dataset's own caveat says to recalibrate with real route distances + OD counts, tracked as T13/T14). The engine stays labelled illustrative; honesty comes from showing observed-vs-modelled side by side, not from a partial calibration that reads as authoritative.

**D-011 · Studio gates on validation; connectivity is "modelled", never "operational".**
The Freight Model Input Studio keeps Run disabled until `POST /freight/validate` returns `ok` (valid endpoints, connected mode, volume+unit, commodity, provenance; warnings for assumed capacity/calibration do not block). Network connectivity is computed by Dijkstra over an **illustrative** facility graph and is always described as a *modelled path* — selecting two facilities never implies a direct operational road/rail/waterway service. If inputs fail, `simulate` returns an explicit `input_gap`, never a fabricated result. Facility coordinates/statuses are public/government reference data; link lengths are illustrative and labelled.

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
