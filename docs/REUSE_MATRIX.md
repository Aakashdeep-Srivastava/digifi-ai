# Reuse Decision Matrix

**Scope:** every real file under `backend/` (`api/`, `core/`, `services/`, `models/`, `data/`, `scripts/`, `demo/`, root) and `frontend/src/` (`pages/`, `components/`, `services/`, `utils/`, `styles/`, `context/`, `data/`, `public/data/`). Each row's "What it actually does" was confirmed by reading the file, not inferred from the name.

The repo is the upstream MIT **digiFi** supply-chain crisis demo (a Globot maritime crisis walkthrough grafted onto an older DJI sales-AI chatbot core). We are repurposing it into **Digifi AI** — an India export-freight platform with two products: **Twin** (operational port-hinterland digital twin) and **Freight** (strategic corridor model). This matrix records, file by file, what we keep and how.

## Decision key

| Code | Meaning |
|------|---------|
| **R** | Reuse as-is — generic, correct, no change needed. |
| **A** | Adapt / refactor — keep the file, change it for the Digifi journey. **A (key)** marks the load-bearing agent / auth / document-intelligence / knowledge-base assets. **A/R** marks UI we reuse largely intact per the PRD. |
| **P** | Park — keep in the repo but out of the Digifi journey: behind `/demo` or a feature flag (finance/hedging/stock/market and the Globot crisis demo). |
| **D** | Delete from repo — dead legacy code, or branding that must leave the Digifi UI. |
| **N** | Would-be-new — **N (already built)** means the platform code we have already written (platform pages/nav, scenario routes, LLM factory). |

> Grouped rows: the 47 `components/ui/*` shadcn primitives, the 12 `public/data/*` demo geo datasets, the persisted ChromaDB store under `data/vectordb/**`, and the `data/mock/*.json` seeds are each collapsed into one row for readability.

---

## 1. Repo hygiene (root)

| Path | What it actually does (verified) | Decision | Digifi use |
|------|----------------------------------|----------|------------|
| `README.md` | Describes digiFi as an open-source supply-chain decision-support demo (CrewAI + Gemini + Deck.gl); mock/synthetic-by-default disclaimer. | A | Rewrite for Digifi (India freight; Twin + Freight; Bedrock). |
| `LICENSE` | MIT license of the upstream project. | R | Keep (upstream attribution). |
| `CHANGELOG.md`, `ROADMAP.md`, `AGENTS.md`, `CONTRIBUTING.md`, `GOVERNANCE.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `SUPPORT.md` | Standard OSS governance / contributor docs. | A | Keep; refresh content to Digifi as they go stale. |
| `docs/OPENAI_API_PLAN.md`, `docs/THIRD_PARTY_PROVENANCE.md`, `docs/assets/` | Legacy planning + provenance notes + image assets. | A | Keep provenance; supersede OpenAI plan (we are Bedrock-first). |
| `.gitignore`, `stop.sh`, `.github/` | Ignore rules, a stop helper script, CI/workflow dir. | R | Keep. |
| `backend/Dockerfile`, `backend/requirements.txt` | Backend container + Python deps (FastAPI, CrewAI, Gemini, Chroma). | A | Keep; prune hedging/stock deps when those are parked. |
| `frontend/package.json`, `frontend/pnpm-lock.yaml`, `frontend/pnpm-workspace.yaml`, `frontend/vite.config.js`, `frontend/index.html`, `frontend/vercel.json` | Frontend build + deploy config (Vite, pnpm, Vercel). | R | Keep. |
| `frontend/dist/`, `frontend/node_modules/`, `backend/__pycache__/` | Build artifacts / installed deps / bytecode caches. | D | Should be git-ignored, not tracked. |

---

## 2. Backend — `api/`

| Path | What it actually does (verified) | Decision | Digifi use |
|------|----------------------------------|----------|------------|
| `api/__init__.py`, `api/v2/__init__.py` | Package markers. | R | Keep. |
| `api/deps.py` | `get_current_user` FastAPI dependency; parses `Bearer` token via `core.security.verify_token`. | A (key) | Auth dependency for platform endpoints. |
| `api/analytics.py` | `/api/analytics` router; aggregates stats from JSON/DB with `Counter`. | A | Adapt for Digifi admin/usage analytics. |
| `api/v2/scenario_routes.py` | **Digifi** `/api/v2/freight/simulate` + `/api/v2/twin/simulate`: deterministic model estimates + Bedrock (Claude Sonnet) analyst summary with templated fallback. | N (already built) | Core platform simulation API. |
| `api/v2/maritime_routes.py` | Vessel mgmt, document upload, compliance-check endpoints. | A (key) | Document-intelligence + compliance backbone for Freight/Twin. |
| `api/v2/visual_risk_routes.py` | Gemini-Vision risk endpoints (satellite/video → supply-chain risk). | A | Reuse vision analysis for corridor/port risk panels. |
| `api/v2/demo_routes.py` | WebSocket autoplay for the Globot crisis demo. | P | `/demo` only. |
| `api/v2/hedge_routes.py` | Financial hedging endpoints. | P | Behind `/demo` or feature flag. |
| `api/v2/market_sentinel_routes.py` | Geopolitical "market sentinel" risk feed (uses `random`/stubbed fetch). | P | Behind `/demo` or feature flag. |

---

## 3. Backend — `core/`

| Path | What it actually does (verified) | Decision | Digifi use |
|------|----------------------------------|----------|------------|
| `core/__init__.py` | Package marker. | R | Keep. |
| `core/crew_orchestrator.py` | Feature-flagged CrewAI orchestration over the RAG KB; emits answer + confidence/handoff/product-tag. | A (key) | Base for Digifi agent orchestration. |
| `core/handoff_manager.py` | AI→human handoff logic — **currently fully commented out** (dead). | A (key) | Reactivate/refactor if Twin/Freight needs human-in-the-loop escalation. |
| `core/reasoning_schemas.py` | Typed Pydantic records for the decision-support UI (activity summaries + evidence; explicitly not autonomous action). | A (key) | Reasoning/CoT contract for platform agents. |
| `core/llm_factory.py` | Shared LLM factory: Bedrock-first (EC2 instance role via IMDS) with Gemini/OpenAI/Ollama fallback + concurrency guard. | N (already built) | Shared model layer for all crews + scenario routes. |
| `core/security.py` | Clerk JWT verification via `PyJWKClient` (JWKS). | A (key) | Platform auth. |
| `core/clerk_auth.py` | Clerk auth: `get_current_user`, `User` model, httpx + jose JWT. | A (key) | Platform auth. |
| `core/document_tools.py` | CrewAI tools: classify docs, extract metadata, check requirements. | A (key) | Document intelligence for freight paperwork. |
| `core/maritime_tools.py` | CrewAI tools querying maritime regs / port info / documents. | A (key) | Adapt to India freight regs + facilities. |
| `core/crew_document_agents.py` | Multi-agent crew: classification → requirements lookup → gap analysis. | A (key) | Document gap analysis for Freight/Twin. |
| `core/crew_maritime_compliance.py` | Multi-agent crew for route compliance analysis. | A (key) | Adapt to India corridor/customs compliance. |
| `core/crew_missing_docs_workflow.py` | 3-agent gap detection over structured `UserDocument` records vs route requirements (incl. RAG semantic verify). | A (key) | Missing-docs workflow for freight shipments. |
| `core/hedge_agent.py` | AI hedging agent (fuel/FX/freight-rate risk). | P | `/demo` / feature flag. |
| `core/hedging_strategies.py` | Hedge-ratio / instrument-selection strategy calculations. | P | `/demo` / feature flag. |
| `core/crew_stock_research.py` | Stock/company research crew + OpenAI connection test. | P | `/demo` / feature flag. |
| `core/chatbot.py` | Legacy DJI sales RAG chatbot — **fully commented out**. | D | Dead legacy; remove (see note on `main.py` coupling). |
| `core/classifier.py` | Legacy DJI customer classifier — **fully commented out**. | D | Dead legacy; remove. |

---

## 4. Backend — `services/`

| Path | What it actually does (verified) | Decision | Digifi use |
|------|----------------------------------|----------|------------|
| `services/maritime_knowledge_base.py` | RAG KB over ChromaDB with Gemini embeddings. | A (key) | India freight/policy knowledge base. |
| `services/enhanced_knowledge_base.py` | Advanced RAG (metadata filter, hybrid, rerank) — **currently commented out**. | A (key) | Reinstate for higher-quality retrieval. |
| `services/mock_knowledge_base.py` | Loads `data/mock/*.json` (freight rates, HS codes, incoterms, congestion…) into LangChain docs for agent testing. | A (key) | Seed KB until official sources ingested; relabel as heuristic. |
| `services/document_service.py` | User doc upload/mgmt; metadata+OCR text → ChromaDB, files to disk. | A (key) | Freight document store. |
| `services/ocr_service.py` | OCR via Gemini Vision (PDF/PNG/JPG certificates/permits). | A (key) | OCR for freight paperwork. |
| `services/compliance_service.py` | Route compliance checking; integrates with CrewAI. | A (key) | India corridor/customs compliance. |
| `services/compliance_report_generator.py` | Structured, business-friendly compliance reports from KB + doc analysis. | A (key) | Freight compliance reports. |
| `services/visual_risk_service.py` | Gemini-2.0-Flash vision analysis of satellite/news/traffic for risk. | A | Corridor/port visual-risk panels. |
| `services/market_data_service.py` | Fuel/FX/freight-rate/volatility/crisis market data. | P | `/demo` / feature flag. |
| `services/market_returns.py` | Stock return/volatility via pandas-datareader/Stooq — **commented out**. | P | `/demo` / feature flag. |
| `services/llm_service.py` | Legacy Ollama/OpenAI LLM service — **commented out**, superseded by `llm_factory`. | D | Remove (superseded). |

---

## 5. Backend — `models/`, `data/`, `scripts/`, `claude_skill/`, root

| Path | What it actually does (verified) | Decision | Digifi use |
|------|----------------------------------|----------|------------|
| `models/__init__.py` | SQLAlchemy models (Customer, Conversation, Message, Handoff…) — legacy sales schema. | A | Adapt; add Digifi freight/twin tables (see DATA_SOURCES.md). |
| `models/compliance_report.py` | Pydantic DTOs for compliance reports. | A (key) | Compliance report shapes. |
| `data/mock/*.json` | Static mock: `carrier_routes`, `freight_rates`, `hs_codes`, `incoterms`, `port_congestion`, `sanctions_list`. | A | Heuristic seeds for Freight; replace with official sources, relabel. |
| `data/vectordb/**` | Persisted ChromaDB store (imo_conventions, psc_requirements, port/regional regulations). | A | Keep maritime KB; extend with India freight/policy corpora. |
| `data/virtual_users.json` | Virtual/demo user fixtures. | P | Demo only. |
| `data/product_tags/*.png` | DJI drone product-tag images (`m30`, `m400`, `dock3`). | D | Irrelevant to Digifi; remove. |
| `scripts/ingest_maritime_data.py` | Maritime reg ingestion pipeline (IMO/PSC/all). | A | Template for the Digifi source-ingestion pipeline. |
| `scripts/load_knowledge_base.py`, `scripts/load_maritime_regulations.py`, `scripts/load_port_data.py` | Loaders populating ChromaDB from regs/port corpora. | A | Adapt to India freight corpora. |
| `scripts/seed_port_data.py` | Seeds port data into the DB. | A | Adapt to India ports/facilities. |
| `scripts/reset_collections.py` | Resets ChromaDB collections (embedding-dim fix utility). | A | Keep as ops utility. |
| `scripts/test_compliance_check.py`, `scripts/test_knowledge_base_queries.py` | Dev test scripts for compliance + KB queries. | A | Keep; retarget to Digifi content. |
| `claude_skill/financial_hedging/scripts/portfolio_optimizer.py`, `risk_calculator.py` | Hedging portfolio optimisation + VaR/hedge-ratio calc. | P | `/demo` / feature flag. |
| `config.py` | Pydantic settings (DB URL, rate limits, provider keys…). | A | Keep; extend for Digifi. |
| `database.py` | SQLAlchemy engine/session from settings. | R | Keep. |
| `schemas.py` | Legacy Pydantic request DTOs (human message, handoff). | A | Trim/adapt. |
| `start_server.py` | Uvicorn launcher. | R | Keep. |
| `main.py` | FastAPI app: wires all routers, rate-limit + CORS, Clerk-protected routes. **Legacy `/api/chat`, `/api/classify` paths still reference the now-uninitialised `chatbot`/`classifier` globals — dead/broken endpoints.** | A | Keep as app entry; prune the dead sales endpoints when deleting `chatbot.py`/`classifier.py`. |
| `test_hedging_system.py` | End-to-end hedging test. | P | `/demo` / feature flag. |
| `tests/test_demo.py` | TestClient test for the demo. | P | Demo only. |

---

## 6. Frontend — `pages/`

| Path | What it actually does (verified) | Decision | Digifi use |
|------|----------------------------------|----------|------------|
| `pages/platform/PlatformHome.tsx` (+ `DataPage`, `AgentsPage` exports) | Digifi platform home / Data / Agents screens; renders `PlatformNav`. | N (already built) | Platform shell. |
| `pages/platform/FreightStudio.tsx` | Freight scenario builder (ports, modes, corridor inputs) → `/api/v2/freight/simulate`. | N (already built) | Freight scenario studio. |
| `pages/platform/TwinStudio.tsx` | Twin scenario builder (port-hinterland evacuation) → `/api/v2/twin/simulate`. | N (already built) | Twin scenario studio. |
| `pages/platform/dashboard/FreightDashboard.tsx` | Freight dashboard (pipeline, KPIs, charts) on the shared shell. | N (already built) | Freight dashboard. |
| `pages/platform/dashboard/TwinDashboard.tsx` | Twin live-ops dashboard (container/truck/rake KPIs, recharts). | N (already built) | Twin dashboard. |
| `pages/platform/dashboard/ProductDashboard.tsx` | Shared dashboard shell (left rail, agents strip, map, ask bar). | N (already built) | Reused shell for both Twin + Freight dashboards. |
| `pages/platform/dashboard/IndiaMap.tsx` | India map (react-simple-maps) with real western-corridor nodes (JNPA, ICDs, rail/truck links). | N (already built) | Map for Twin/Freight dashboards. |
| `pages/PaymentPage.tsx` | Marketing/landing page (now the app landing, routed from `/` → `/pay`). | A | Rework into the Digifi landing. |
| `pages/DocumentUploadPage.tsx` | Document upload UI (shadcn card/select/input). | A | Freight document intake. |
| `pages/SignInPage.jsx` | Clerk `<SignIn>` wrapper. | R | Platform auth. |
| `pages/AdminPage.jsx` | Admin view pulling backend + analytics (Clerk-gated). | A | Adapt for Digifi admin. |
| `pages/admin/AdminDashboard.tsx` | Admin dashboard (antd + recharts). | A | Adapt for Digifi admin. |
| `pages/DemoPage.tsx` | Globot crisis demo (maps, timeline, CoT, visual-risk). | P | `/demo` only. |
| `pages/PortSelectionPage.tsx` | Globot demo port picker → demo. | P | `/demo` only. |
| `pages/UsersHome.jsx` | Legacy user landing (Clerk). | P | Not in Digifi journey. |

---

## 7. Frontend — `components/` (standalone + `platform/`)

| Path | What it actually does (verified) | Decision | Digifi use |
|------|----------------------------------|----------|------------|
| `components/platform/PlatformNav.tsx` | Top nav for the platform (Home/Twin/Freight/Data/Agents). | N (already built) | Platform nav. |
| `components/AgentCoTPanel.tsx` | Agent chain-of-thought panel (reasoning stream + debate + decision + execution). | A/R | Reasoning UI for Twin/Freight agents. |
| `components/ReasoningStep.tsx` | Single reasoning-step card (typewriter, confidence, RAG source). | A/R | Reasoning UI. |
| `components/DebateView.tsx` | Adversarial-agent debate visualisation. | A/R | Reasoning UI. |
| `components/ExecutionView.tsx` | Execution-phase progress view. | A/R | Reasoning UI. |
| `components/AIAgentCard.tsx` | Agent status card (thinking/completed/alert/idle). | A/R | Agents strip. |
| `components/CompliancePanel.tsx` | Compliance workflow panel (port picker, doc summary, gap analysis). | A/R | Freight/Twin compliance UI. |
| `components/VisualRiskPanel.tsx` | Gemini-Vision visual-risk result display. | A/R | Corridor/port risk UI. |
| `components/RAGSourceCard.tsx` | Expandable RAG knowledge-source citation card. | A/R | Citations in "Ask" answers. |
| `components/GlobalMap2DDeck.tsx` | Deck.gl 2D map (countries + routes + ships; zoom controls). | A/R | Base for Twin/Freight map layers. |
| `components/CrisisTimeline.tsx` | Animated event timeline over mock ships (recharts/motion). | A/R | Reuse for Twin event log / timeline. |
| `components/CommonHeader.tsx` | Marketing (non-platform) header (Clerk UserButton, antd dropdown). | A | Marketing-side header. |
| `components/AgentWorkflow.tsx` | Agent workflow wiring `marketSentinel` + `hedgeApi`. | P | Finance demo. |
| `components/GlobalMap2D.tsx` | Deck.gl 2D crisis map (H3 hexes, local geo JSON). | P | `/demo` only. |
| `components/GlobalMap3D.tsx` | Deck.gl globe-view crisis map. | P | `/demo` only. |
| `components/Globe3D.tsx` | Deck.gl arc/scatter globe. | P | `/demo` only. |
| `components/RouteSelector.tsx` | Demo route-option selector. | P | `/demo` only. |
| `components/RouteLegend.tsx` | Demo map legend. | P | `/demo` only. |
| `components/ShipDetailsCard.tsx` | Demo ship-detail card. | P | `/demo` only. |
| `components/DemoStartScreen.tsx` | Demo/port-selection start screen. | P | `/demo` only. |
| `components/AzureBadges.tsx` | Azure service-branding badges. | D | Remove from Digifi UI. |
| `components/AzureIntegration.tsx` | Azure integration branding block. | D | Remove from Digifi UI. |
| `components/DEPRECATED_LiveDataStream.tsx` | Deprecated live-data stream chart. | D | Remove. |
| `components/figma/ImageWithFallback.tsx` | Generic `<img>` with fallback SVG. | R | Keep (generic). |
| `components/documents/DocumentUploadZone.tsx`, `AnalysisProgress.tsx`, `GapAnalysisReport.tsx`, `index.ts` | Document-intelligence UI (upload zone, analysis progress, gap report). | A/R | Freight document intake + gap report. |
| `components/ui/*` (47 shadcn primitives) | shadcn/ui design-system components (button, card, dialog, table, tabs, chart…). | A/R | Shared design system for the platform. |
| `components/Admin/DashboardCharts.jsx` | Recharts admin charts. | A | Reuse for Digifi admin analytics. |
| `components/Admin/ConversationDetail.jsx`, `CustomerList.jsx`, `HandoffDetail.jsx`, `HandoffQueue.jsx`, `HandoffStats.jsx` (+ `*.module.css`) | Legacy DJI sales CRM console (conversations, customers, handoff queue). | P | Not in Digifi journey; park. |
| `components/ChatWidget/ChatWidget.jsx` (+ `.module.css`) | Legacy DJI sales chat widget (antd + polling). | P | Not in Digifi journey; park. |

---

## 8. Frontend — `services/`, `utils/`, `context/`, `data/`, `styles/`, `public/data/`, entry

| Path | What it actually does (verified) | Decision | Digifi use |
|------|----------------------------------|----------|------------|
| `services/documentApi.ts` | Axios client for document upload + `detectMissingDocuments()`. | A (key) | Freight document intelligence. |
| `services/visualRiskApi.ts` | Client for `/api/v2/visual-risk`. | A | Visual-risk panels. |
| `services/reasoningService.ts` | Reasoning-stream client. | A/R | Reasoning UI. |
| `services/websocket.ts` | Generic `useWebSocket` hook. | A | Reuse for Twin live ops / streams. |
| `services/api.js` | Axios base + legacy chat API. | A | Keep base; drop legacy chat calls. |
| `services/hedgeApi.ts` | Hedging API client. | P | Finance demo. |
| `services/marketSentinel.ts` | Market-sentinel client. | P | Finance demo. |
| `services/maritimeRouteAPI.ts` | External shipping-route fetch for the demo map. | P | `/demo` only. |
| `services/messageService.js` | Legacy chat polling/WebSocket strategy. | P | Legacy sales chat. |
| `utils/timeUtils.ts` | Generic UTC time helpers. | R | Keep. |
| `utils/pathDensifier.ts` | Great-circle path densifier (nautical miles) for maps. | P | `/demo` map math. |
| `utils/routeCalculator.ts` | Maritime route calculation over the sea-lane graph. | P | `/demo` only. |
| `utils/routeData.ts` | Sea-lane graph (nodes/edges) for pathfinding. | P | `/demo` only. |
| `utils/shipData.ts` | Globot mock ship dataset. | P | `/demo` only. |
| `context/HeaderContext.tsx` | React context for marketing header title/subtitle/icon. | A | Marketing-side header state. |
| `data/ports.ts` | 130+ global ports (demo). | P | `/demo` only. |
| `data/seaRegions.ts` | Simplified sea-region GeoJSON (demo). | P | `/demo` only. |
| `styles/index.css`, `tailwind.css`, `fonts.css`, `theme.css`, `App.css` | Global/Tailwind/font/theme styles. | A/R | Shared platform styling. |
| `styles/reasoning.css` | Reasoning-UI styles. | A/R | Reasoning UI. |
| `styles/payment.css` | Landing (PaymentPage) styles. | A | Landing styling. |
| `styles/demo.css`, `map.css` | Demo + map styles. | P | `/demo` only. |
| `public/data/*` (12 files: `countries.geojson`, `oceans.geojson`, `*_cells.json`, `*_labels.json`, crisis zones, `paths.json`) | Global maritime geo + Globot crisis datasets for the demo globe. | P | `/demo` only. |
| `src/main.jsx` | React/Vite entry (Clerk provider). | R | Keep. |
| `src/App.jsx` | Router: `/` → `/pay` landing, platform routes (`/twin`, `/freight`, `/data`, `/agents`), `/demo`, Clerk-gated `/admin`. | A | Keep as router; prune parked routes as flags land. |

---

*Classification reflects the repo as of 1 Dec 2026. "Commented-out" / "dead" notes are verified in-file facts, not assumptions.*
