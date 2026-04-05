# Phase 1: Foundation And Protocol - Context

**Gathered:** 2026-04-04
**Status:** Ready for planning
**Source:** Consolidated from current PRD and live design discussion

<domain>
## Phase Boundary

Define Aftercare's foundational information architecture and file protocol so the
project has a stable post-build operating model. This phase establishes the
core concepts, document boundaries, runtime truth model, and simplest durable
data structures. It does not need to implement the full execution engine or
bind to any one build system.

</domain>

<decisions>
## Implementation Decisions

### Product framing
- **D-01:** Aftercare is a generic post-build operating layer, not a tool built specifically for any named build skill.
- **D-02:** The system should model common build shapes abstractly rather than encode tool-specific assumptions.
- **D-03:** The right design center is artifact-driven aftercare, not adapter-first routing.

### Build-shape abstraction
- **D-04:** Build systems should be understood through generic build shapes such as roadmap-driven, spec-driven, pipeline-driven, or hybrid.
- **D-05:** Scanner logic should identify artifact roles and build shape evidence, not ask "which specific skill made this."

### Core information layers
- **D-06:** `OVERVIEW.md` is the stable project map.
- **D-07:** `STATE.md` is the current operational view.
- **D-08:** `HISTORY/*` stores append-only trajectory data.
- **D-09:** `OVERVIEW.md` must stay stable and should not include transient blocker or queue details.
- **D-10:** `STATE.md` should contain current blockers, current focus, queue snapshot, latest signals, and next moves.

### Primary data model
- **D-11:** The simplest foundational raw objects are scan, ticket, update/run record, and event.
- **D-12:** Derived views such as `OVERVIEW.md` and `STATE.md` should be built from raw facts rather than treated as the primary source of truth.
- **D-13:** Queue is execution-layer state, not the center of project understanding.

### Ticket model
- **D-14:** Ticket should remain relatively stable and hold the problem statement, status, acceptance, and current resolution summary.
- **D-15:** Process history should not be collapsed entirely into the ticket body.
- **D-16:** Use a lightweight `ticket + updates` mental model rather than a heavy standalone run system.

### Scanner-first foundation
- **D-17:** The first primitive of Aftercare should be project scanning and overview generation.
- **D-18:** Scanner outputs should focus on identifying canonical truth sources, build shape, recurring friction, structural gaps, and reading order.
- **D-19:** The project should be explainable to a new executor through `OVERVIEW.md` before queue execution begins.

### the agent's Discretion
- Exact directory names inside history storage
- Whether raw scan output and normalized scan output are split immediately or in a later phase
- Precise file format choice for updates/events where the semantics remain the same

</decisions>

<specifics>
## Specific Ideas

- "Not around who executes, but around what the build leaves behind."
- "Scan first, normalize second, queue third, history fourth, execution handoff last."
- "If this information is likely to change next week, it should not go into OVERVIEW.md."
- `OVERVIEW.md = stable map`
- `STATE.md = current situation`
- `HISTORY/* = how it evolved`
- `Ticket + Ticket Updates` is preferred over stuffing all execution process into a single ticket body.

</specifics>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Product definition
- `.planning/PRD.md` — Current product framing, command surface, and success criteria
- `.planning/PROJECT.md` — Core value, active requirements, and constraints for the repository itself

### Scope and roadmap
- `.planning/REQUIREMENTS.md` — Phase-mapped requirements and out-of-scope boundaries
- `.planning/ROADMAP.md` — Phase boundary and milestone structure for Aftercare itself
- `.planning/STATE.md` — Current repo status and open risks before phase planning

### Existing research
- `.planning/research/gsd-patterns.md` — Structural patterns to borrow from workflow-first systems
- `.planning/research/executor-integration.md` — Earlier integration thinking, useful mostly as contrast and prior art

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `bin/aftercare-tools.cjs`: already demonstrates file-first runtime state, queue selection, and summary generation patterns
- `references/file-protocol.md`: current runtime contract that will need to align with the newer stable-map/current-state/history model
- `templates/*.md`: existing markdown-first template direction can be extended to the new information architecture

### Established Patterns
- The repo is already markdown-first and workflow-first, so the phase should preserve that shape
- Runtime state currently lives under `.aftercare/`, which is a workable base for truth and operational data

### Integration Points
- Planning docs in `.planning/` will need to stay aligned with whatever final overview/state/history protocol Phase 1 defines
- Queue/runtime files should remain compatible with the current lightweight utility script while the model evolves

</code_context>

<deferred>
## Deferred Ideas

- Concrete executor plugin/adaptation mechanics for multiple build ecosystems
- Full queue automation and richer execution orchestration
- Multi-project control views
- Whether scan output should split into raw and normalized layers immediately or in a later phase

</deferred>

---

*Phase: 01-foundation-and-protocol*
*Context gathered: 2026-04-04*
