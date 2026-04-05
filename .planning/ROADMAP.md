# Roadmap: Aftercare

**Version:** v0.1
**Defined:** 2026-04-04

## Milestone

Deliver an initial Aftercare repo that is legible, workflow-first, and ready
for iterative implementation of queue workflows and downstream integrations.

## Phase 1: Foundation And Protocol

Goal:
Define the project identity, repo shape, and file protocol.

Status:
Complete on 2026-04-04 after verification passed.

Requirements:
- FND-01
- FND-02
- FND-03

**Plans:** 3 plans

Plans:
- [x] 01-01-PLAN.md — Reframe repo identity and core docs around the scanner-first operating model
- [x] 01-02-PLAN.md — Rewrite the `.aftercare/` file protocol and foundational templates
- [x] 01-03-PLAN.md — Align runtime seeding and the dogfood `.aftercare/` state with the new contract

Success criteria:
- Planning docs exist
- Repo structure exists
- `.aftercare/` runtime contract is documented

## Phase 2: Queue Lifecycle

Goal:
Stand up the first usable ticket queue model.

Status:
Complete on 2026-04-04 after verification passed.

Requirements:
- QUE-01
- QUE-02
- QUE-03
- QUE-04

**Plans:** 3 plans

Plans:
- [x] 02-01-PLAN.md — Harden ticket intake, manual state transitions, and append-only event history
- [x] 02-02-PLAN.md — Build operator-friendly queue read models and state projection
- [x] 02-03-PLAN.md — Separate read-only selection from explicit queue claim semantics

Success criteria:
- Tickets can be recorded
- Queue state is inspectable
- Next-ticket selection logic is defined and executable

## Phase 3: Package And Adapter Layer

Goal:
Define execution packaging and downstream workflow integration points.

Requirements:
- EXE-01
- EXE-02
- INT-01
- INT-02
- INT-03
- INT-04

Success criteria:
- Context package template exists
- Run result template exists
- Adapter contract exists for multiple executor families

## Phase 4: Summaries And Mainline Sync

Goal:
Summarize durable outcomes and sync them back into project memory.

Requirements:
- EXE-03
- INT-05

Success criteria:
- Queue digest workflow exists
- GSD sync workflow exists
- Summary template exists

## Phase 5: Command Surface And Operator UX

Goal:
Make the command set coherent enough for skill wrappers and future manager flows.

Requirements:
- supports operational help and clean workflow mapping

Success criteria:
- command reference exists
- help workflow exists
- repo reads like a product, not a loose note dump

## Notes

- This roadmap is for building Aftercare itself.
- The runtime queue for any target repo will live under `.aftercare/`.

---
*Last updated: 2026-04-04 after Phase 02 completion*
