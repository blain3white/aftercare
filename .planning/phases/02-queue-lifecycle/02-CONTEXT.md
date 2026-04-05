# Phase 2: Queue Lifecycle - Context

**Gathered:** 2026-04-04
**Status:** Ready for planning
**Source:** Consolidated from live discussion immediately after Phase 01

<domain>
## Phase Boundary

Stand up the first usable ticket queue model for Aftercare. This phase covers
ticket intake, queue state visibility, next-ticket recommendation, explicit
claiming into `in_progress`, and the core ticket state machine. It does not
turn Aftercare into an execution orchestrator and does not expand adapter or
plugin mechanics.

</domain>

<decisions>
## Implementation Decisions

### Queue truth and storage
- **D-01:** `tickets.jsonl` remains the canonical queue truth in Phase 02.
- **D-02:** `state.json`, `queue-view.json`, and `.aftercare/STATE.md` remain derived views.
- **D-03:** `history/events` becomes the first real append-only history layer in Phase 02.
- **D-04:** `history/updates` and `history/scans` keep their place in the model, but do not become heavy Phase 02 deliverables.

### Lifecycle semantics
- **D-05:** `add-ticket` must be usable at any time, even while another ticket is already `in_progress`.
- **D-06:** Newly added tickets always enter `queued`.
- **D-07:** The queue is single-active: only one ticket may be `in_progress` at a time.
- **D-08:** The queue is non-preemptive: newly added tickets never automatically interrupt the current `in_progress` ticket.

### Selection and claim behavior
- **D-09:** `pick-next` is read-only and must not mutate ticket state.
- **D-10:** `start <id>` is the explicit claim action that moves a ticket from `queued` to `in_progress`.
- **D-11:** If a ticket is already `in_progress`, `start <id>` is rejected by default.
- **D-12:** After the active ticket leaves `in_progress`, the next candidate is recomputed from the queued set using priority plus FIFO.

### Priority and exclusion rules
- **D-13:** Automatic selection order is `P0 > P1 > P2`.
- **D-14:** Ties within the same priority use FIFO on `created_at`.
- **D-15:** `blocked`, `deferred`, and `cancelled` tickets are excluded from automatic selection.
- **D-16:** Manual override is allowed through `start <id>` even when the requested ticket is not the current top candidate, but the system should surface a warning.

### Scope and command surface
- **D-17:** Phase 02 should not make `run-next` the design center.
- **D-18:** Phase 02 should focus on `add`, `list`, `pick-next`, `start`, and manual status transitions.
- **D-19:** A separate `pick <id>` command is not required for Phase 02 if `show <id>` and `start <id>` together cover preview and claim needs.

### the agent's Discretion
- Exact JSON return shape for `list`, `summary`, and `pick-next`
- Whether `history/events` uses one append-only JSONL file or a lightweight partitioned layout inside the directory
- Exact warning text when `start <id>` bypasses the current top candidate

</decisions>

<specifics>
## Specific Ideas

- "I can随时提交新的 ticket，然后也不会影响它当前的进行时。"
- New tickets should queue smoothly while the current work continues.
- Reordering should happen at task boundaries, not by interrupting active work.
- `pick-next` should answer "who would be next" without claiming anything.
- `start <id>` should be the explicit claim boundary.

</specifics>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Product and scope
- `.planning/PRD.md` — Current product framing and command surface
- `.planning/PROJECT.md` — Active constraints and validated Phase 01 decisions
- `.planning/REQUIREMENTS.md` — `QUE-01` through `QUE-04`
- `.planning/ROADMAP.md` — Phase 02 boundary and milestone shape
- `.planning/STATE.md` — Current repo status and risks after Phase 01

### Foundation carried forward from Phase 01
- `.planning/phases/01-foundation-and-protocol/01-CONTEXT.md` — Scanner-first and overview-led architectural decisions
- `.planning/phases/01-foundation-and-protocol/01-VERIFICATION.md` — Verified Phase 01 boundaries and artifacts
- `references/information-architecture.md` — Stable/current/history split
- `references/file-protocol.md` — Foundational `.aftercare/` contract
- `references/queue-principles.md` — Queue semantics beneath overview/state/history

### Existing command and runtime surface
- `commands/aftercare/command-reference.md` — Current public command surface
- `workflows/add-ticket.md` — Existing intake flow
- `workflows/list-queue.md` — Existing queue viewing flow
- `workflows/set-ticket-status.md` — Existing manual transition flow
- `workflows/run-next.md` — Transitional execution-oriented command that must not become Phase 02's center
- `bin/aftercare-tools.cjs` — Current runtime utility implementation
- `tests/aftercare-tools.test.mjs` — Existing runtime regression coverage

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `bin/aftercare-tools.cjs`: already implements ticket storage, derived queue state, and basic status updates
- `tests/aftercare-tools.test.mjs`: already covers queue ordering and simulated run flows in temp directories
- `.aftercare/STATE.md`: already exists as a derived current-state projection and can be expanded for queue lifecycle visibility

### Established Patterns
- Runtime truth is file-first and Markdown-aware
- Derived files are recomputed from canonical records rather than treated as the deepest truth
- Compatibility helpers may continue to exist as long as foundational boundaries stay clear

### Integration Points
- Queue lifecycle changes will primarily touch `bin/aftercare-tools.cjs`, `tests/aftercare-tools.test.mjs`, and queue-facing workflow docs
- `.aftercare/history/events` must integrate cleanly with the current compatibility event log path
- Command-surface changes must stay aligned across `README.md`, `workflows/`, and `commands/aftercare/`

</code_context>

<deferred>
## Deferred Ideas

- Real execution orchestration and adapter routing
- Rich `history/updates` records tied to execution attempts
- Scanner persistence beyond the current lightweight foundation
- Complex filtering, dependencies, or daemonized queue loops
- Multi-project queue views

</deferred>

---

*Phase: 02-queue-lifecycle*
*Context gathered: 2026-04-04*
