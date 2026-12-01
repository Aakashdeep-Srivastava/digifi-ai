# Third-Party Provenance

Digifi AI is built by **Xphora AI Technology Pvt Ltd** (DPIIT No. DIPP200691). It
adapts components from an upstream, MIT-licensed project. This document records that
provenance to satisfy the MIT License and to be transparent with reviewers about what
was reused versus newly built.

## Upstream project

| Item | Value |
| --- | --- |
| Project | "Globot" (upstream) |
| Licence | MIT |
| Author (copyright holder) | Vector897 |
| Reuse basis | MIT permits reuse/modification provided the copyright and permission notice are retained (see `LICENSE`). |

> The upstream project's award/recognition is **its own**, not Xphora's, and is **not**
> displayed anywhere in Digifi's product or marketing. Any such asset has been removed
> from Digifi docs and UI.

## Components adapted from upstream (MIT)

| Area | Upstream component(s) | How Digifi uses it |
| --- | --- | --- |
| Multi-agent orchestration | `core/crew_orchestrator.py`, `core/handoff_manager.py`, `core/reasoning_schemas.py` | Basis for the Digifi Commander runtime, human-approval flow and reasoning-trace schema. |
| LLM provider factory | `core/llm_factory.py` | Extended with the AWS Bedrock provider (Claude Sonnet 5) for Digifi. |
| Reasoning / agent UI | `AgentCoTPanel.tsx`, `AIAgentCard.tsx`, `AgentWorkflow.tsx`, `DebateView.tsx`, `ReasoningStep.tsx` | Agent Reasoning Trace and agent status cards on the Freight/Twin dashboards. |
| Maps | `GlobalMap2DDeck.tsx`, route/geometry utilities | Reference for the India corridor map layers. |
| Document intelligence / RAG | `crew_document_agents.py`, `document_tools.py`, knowledge-base services | Infrastructure/Document Intelligence agents over Indian policy & port documents. |
| Compliance → report | `compliance_service.py`, `compliance_report_generator.py` | Pattern for the Twin Auditor and Freight Model Auditor reports. |
| Auth | `core/clerk_auth.py`, `core/security.py` | Clerk auth + role enforcement (re-enabled for write actions). |
| shadcn/ui kit | `components/ui/*` | Design-system primitives. |

## New Digifi work (Copyright © 2026 Xphora AI Technology Pvt Ltd)

The India export-freight platform: `pages/platform/**`, `components/platform/**`,
`api/v2/scenario_routes.py`, the Bedrock integration in `core/llm_factory.py`, the
real India map (`IndiaMap.tsx` + `geo-countries.json`), the rate-limiting middleware,
the white-theme brand system, and all forthcoming freight/twin engines, data registry
and ingestion.

## Not our stack — removed from Digifi UI

Upstream Azure-branding components (`AzureBadges.tsx`, `AzureIntegration.tsx`) and
`DEPRECATED_LiveDataStream.tsx` are not part of Digifi's stack and are not shown in the
Digifi product. (AWS is Digifi's cloud.)
