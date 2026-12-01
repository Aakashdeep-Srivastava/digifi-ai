# Digifi AI — Jury Demo Script (~7 min per app)

Live: **https://digifi-ai.vercel.app**. Everything below matches the deployed product.
Honesty note to say up front: *"Every number on screen is computed by a deterministic
engine with a run id and carries a provenance badge. Current inputs are illustrative/
synthetic — the data register shows the official sources we're ingesting to calibrate."*

---

## 0 · Landing (30s)
1. Open `/`. One-line pitch: **"One platform, two problems, complete freight intelligence."**
2. Point out the two problem cards (strategic vs operational) feeding one shared core.
3. Click **Launch App** → `/platform`.

## A · Digifi Freight — strategic model (~3 min)
1. From `/platform`, open **Digifi Freight** (`/freight`).
2. Note the top-right **status chip** ("Live · heuristic data") — honest system state.
3. KPIs (**Modelled** badge + run id/timestamp): Total Freight, Rail/Road share, Emissions —
   all from the freight engine (gravity + logit + assignment), not hard-coded. Hover the
   badge: *"Computed by the engine; parameters illustrative, calibration pending."*
4. Show the **India corridor map**: JNPA → Vadodara → Ahmedabad → Jaipur → Dadri on the
   Western DFC, with live transport vehicles (rake, trucks, vessel).
5. Open the left **Scenario Studio** tab → `/freight/scenario`.
6. Pick origin/destination, toggle **Increase Rail Capacity** + **Evaluate Sustainability**,
   horizon 2030 → **Run Freight Simulation**.
7. It redirects to `/freight?run=<id>` — the dashboard now shows **this run's** KPIs,
   a real baseline-vs-scenario comparison table, and an **Agent Reasoning Trace** (live
   Bedrock/Claude summary — no raw chain-of-thought).

## B · Digifi Twin — operational twin (~3 min)
1. Open **Digifi Twin** (`/twin`).
2. Left **Live Operations**: containers / ready / in-transit / at-risk (from the twin engine).
3. KPIs (**Modelled**): Evacuation progress, dwell, rail utilisation, truck availability.
4. **Evacuation Plan** area chart (planned vs evacuated) + **System Event Log** (plan + audit).
5. Open the Twin **Scenario Studio** (`/twin/scenario`): port JNPA → Dadri ICD, 72-hour window,
   What-if **Increase Rail Evacuation**, objectives Max TEU + Min dwell → **Run DigiTwin Simulation**.
6. Redirects to `/twin?run=<id>` — evacuation curve, dwell and cut-off improve; the event log
   shows the **audit** result (feasible, zero capacity violations) and **missed-handoff risk**.

## C · Data & honesty (~1 min)
1. Open **Data** (`/freight/data`): the register of **23 official India sources**
   (ULIP, LGD, GatiShakti, DFCCIL, ICEGATE, FASTag, e-way bill, IPA, LDB, DGCIS…),
   each with feeds / priority / data-class / status. All **Registered** today —
   "0 ingested, so numbers are illustrative until calibrated."
2. Close: *"The platform, engines, run persistence and honesty layer are real and live;
   the roadmap is calibration against these sources and the real-time ULIP feed."*

---

## Fallbacks during the demo
- If a run is slow (Bedrock summary), the dashboard shows a labelled "Computing…" state and
  then the real numbers — never a fake KPI.
- If the backend is unreachable, the status chip turns red and the demo (`/demo`) still runs
  its client-side timeline. Re-run the smoke test: `BASE=https://digifi-ai.vercel.app bash scripts/smoke.sh`.
