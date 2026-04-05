# Phase 2: Queue Lifecycle - Research

**Researched:** 2026-04-04
**Status:** Ready for planning

## Research Goal

Answer the planning question for Phase 02:

What is the smallest durable queue lifecycle Aftercare needs after the
scanner-first foundation is already in place?

## Executive Recommendation

Phase 02 should create a non-preemptive queue lifecycle, not a partial execution
system.

Recommended shape:

1. canonical queue truth in `tickets.jsonl`
2. derived read models in `state.json`, `queue-view.json`, and `.aftercare/STATE.md`
3. append-only event history in `history/events`
4. read-only selection through `pick-next`
5. explicit claiming through `start <id>`

This keeps the phase aligned with `QUE-01` through `QUE-04` without leaking into
Phase 03 execution packaging.

## Key Finding 1: Keep `tickets.jsonl` As The Canonical Queue Store

The current runtime already uses `tickets.jsonl` successfully.

### Recommendation

Keep `tickets.jsonl` as the canonical queue store for Phase 02.

### Why

- It is already compatible with the current utility layer
- It keeps queue operations simple and append-friendly
- Phase 02 is about lifecycle correctness, not document-per-ticket ergonomics

## Key Finding 2: The Queue Model Should Be Single-Active And Non-Preemptive

The user wants to add tickets freely without interrupting current work.

### Recommendation

Adopt a single-active queue model:

- one `in_progress` ticket at a time
- new tickets can be added at any time
- new tickets do not automatically interrupt the active ticket
- reordering happens only after the active ticket leaves `in_progress`

### Why

- It matches the desired "丝滑、不阻塞" operator experience
- It keeps `STATE.md` understandable
- It avoids accidental drift into orchestration logic

## Key Finding 3: `pick-next` And `start` Must Be Different Actions

Selection and claim are different responsibilities.

### Recommendation

- `pick-next` should be read-only
- `start <id>` should explicitly claim a queued ticket into `in_progress`

### Why

- The queue remains inspectable without side effects
- Manual override remains simple
- The boundary between queue lifecycle and execution stays clean

## Key Finding 4: Phase 02 Needs Real Event History Before Richer Updates

Phase 02 is the right moment to make queue events real.

### Recommendation

Write append-only queue events to `history/events` while keeping the existing
compatibility log path alive if needed.

Recommended event types:

- `ticket_added`
- `ticket_started`
- `ticket_blocked`
- `ticket_done`
- `ticket_deferred`
- `ticket_cancelled`

### Why

- State transitions should leave durable traces
- Event history is lighter than a full update model
- It prepares the ground for richer execution history later

## Key Finding 5: The Read Model Should Favor Operator Decisions

The operator needs current clarity, not just raw ticket rows.

### Recommendation

`list`, `summary`, and `.aftercare/STATE.md` should expose:

- counts by status
- the active ticket
- queued tickets grouped by priority
- blocked and deferred summaries
- the next candidate or top queued candidate

### Why

- It answers the operator's immediate question: "what is happening now?"
- It keeps queue visibility derived and consistent with the foundational model

## Minimal File Shape For Phase 02

```text
.aftercare/
  tickets.jsonl
  state.json
  queue-view.json
  STATE.md
  history/
    events/
      events.jsonl
```

### Notes

- `state.json`, `queue-view.json`, and `STATE.md` remain derived views
- `history/events/events.jsonl` is the simplest durable event implementation
- existing compatibility files can remain during the transition

## Recommended Plan Split

### `02-01`

Ticket intake, legal state transitions, and append-only event persistence

### `02-02`

Operator-friendly queue read model and `.aftercare/STATE.md` projection

### `02-03`

Read-only `pick-next`, explicit `start <id>`, and command-surface alignment

## Tradeoffs

### Option A: Make `pick-next` mutate state

Pros:
- fewer commands

Cons:
- selection has side effects
- harder to inspect queue safely
- blurs the line with execution behavior

### Option B: Keep `pick-next` read-only and add `start <id>`

Pros:
- clean queue semantics
- explicit claim boundary
- easier operator reasoning

Cons:
- one more command

### Recommendation

Choose Option B.

## Phase 2 Deliverables That Matter

- ticket lifecycle commands behave predictably
- queue state is readable without replaying ticket history manually
- new tickets can be added anytime without interrupting active work
- selection semantics are explicit, side-effect free, and non-preemptive

---
*Phase: 02-queue-lifecycle*
*Research completed: 2026-04-04*
