# Aftercare

## What This Is

Aftercare is a post-build operating layer for stabilization, cleanup, and
follow-through work. It scans project artifacts, builds a stable overview,
tracks the current aftercare situation, and then routes smaller downstream
tasks without polluting the main build flow.

## Core Value

Keep the main build flow clean while making post-build repair work fast,
structured, and trustworthy.

## Requirements

### Validated

- [x] FND-01 — Validated in Phase 01: workflow-first repo structure is in place
- [x] FND-02 — Validated in Phase 01: `.aftercare/` protocol is defined and seeded
- [x] FND-03 — Validated in Phase 01: build flow versus aftercare flow is documented
- [x] QUE-01 — Validated in Phase 02: operator can add a ticket with priority, area, and queued-first intake semantics
- [x] QUE-02 — Validated in Phase 02: runtime state projects queue counts, active ticket, and grouped queue views
- [x] QUE-03 — Validated in Phase 02: next-ticket selection follows priority plus FIFO without auto-claiming work
- [x] QUE-04 — Validated in Phase 02: queue lifecycle supports queued, in_progress, blocked, done, deferred, and cancelled

### Active

- [ ] Define the minimal context package contract for one downstream execution attempt
- [ ] Define the run result contract and package storage rules
- [ ] Introduce generic downstream adapters for roadmap-driven, spec-driven, pipeline-driven, and repo-local build shapes
- [ ] Design summary and mainline-sync surfaces that turn aftercare outcomes back into durable project memory

### Out of Scope

- Replace the main development system — Aftercare is downstream of build
- Multi-project global operations center in v1 — keep first milestone single-repo
- Always-on daemon orchestration in v1 — start with explicit commands
- Full adapter execution engine in v1 — first define contracts and scaffolding

## Context

The repo follows a workflow-first shape:
Markdown workflows, references, templates, and light utility scripts.
The differentiation is that Aftercare owns post-build follow-through work
instead of mainline feature delivery.

The architecture is now intentionally tool-agnostic. It should reason from
build shapes and artifacts, not from specific tool names.
The queue layer is now real but deliberately bounded: it tracks work intake
and lifecycle without becoming the entire product identity.

## Constraints

- **Workflow Shape**: Markdown-first repository structure — to stay readable and easy to extend
- **Runtime Truth**: File-based state only — to avoid long-chat context rot
- **Scope**: Single-project first milestone — to avoid premature orchestration complexity
- **Compatibility**: Downstream integrations must stay vendor-light — queue logic should not depend on one executor
- **Implementation Style**: Small Node utility layer — enough tooling without turning the project into a CLI-heavy app too early

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Name the system `Aftercare` | Stronger product framing than `Fix Queue` while still matching the post-build role | ✓ Good |
| Scanner-first and overview-led | Stable map and current state must exist before queue execution expands | ✓ Good |
| File truth over chat truth | Prevents state corruption and makes worker replacement safe | ✓ Good |
| Keep integrations generic | Build-shape abstraction is more stable than tool-specific modeling | ✓ Good |
| Separate recommendation from claim | `pick-next` can stay read-only while `start` becomes the explicit ownership boundary | ✓ Good |
| Build a workflow-first scaffold first | Fastest way to make the project legible and extensible | ✓ Good |

---
*Last updated: 2026-04-04 after Phase 02 completion*
