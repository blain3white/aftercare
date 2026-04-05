# Phase 1: Foundation And Protocol - Research

**Researched:** 2026-04-04
**Status:** Ready for planning

## Research Goal

Answer the planning question for Phase 1:

What is the smallest durable foundation Aftercare needs so later phases can
build queueing, execution, and sync behavior without overfitting to any one
build workflow?

## Executive Recommendation

Phase 1 should define the information architecture first and treat execution as
downstream.

Recommended order of concepts:

1. scan
2. artifact registry
3. overview
4. current state
5. history
6. queue
7. ticket
8. updates/events

This keeps Aftercare generic. It explains any build workflow through artifacts,
current state, and historical evolution before it tries to automate repair.

## Key Finding 1: Overview Must Be More Stable Than State

The main design risk is collapsing long-lived project understanding and current
operational signals into one document.

### Recommended split

- `OVERVIEW.md`
  Stable map of the project

- `STATE.md`
  Current operational picture

- `HISTORY/*`
  Append-only evidence of how the project changed

### Why this matters

If current blockers or current queue details live in `OVERVIEW.md`, the document
stops being a stable handoff artifact and becomes a noisy dashboard. That makes
it much less useful to new sessions or new executors.

## Key Finding 2: Scanner-First Is the Right Foundation

Queueing is useful, but scanning is more foundational.

Without scanning, Aftercare becomes a generic issue bucket.
With scanning, it becomes a project-aware post-build layer.

### Smallest useful scanner outputs

- detected build shape
- canonical truth sources
- delivery topology
- recurring friction
- structural gaps
- recommended reading order

### Recommendation

Phase 1 should define the scanner outputs and overview format, even if scanner
implementation remains lightweight.

## Key Finding 3: Build Shape Should Stay Abstract

The most stable abstraction is not named tools but named shapes.

### Recommended shapes

- `roadmap-driven`
- `spec-driven`
- `pipeline-driven`
- `hybrid`

### Why

This abstraction survives changes in tooling and lets Aftercare reason from
artifacts instead of vendor names.

## Key Finding 4: The Simplest Durable Raw Model Is Small

The smallest raw fact model that still supports history is:

- scan
- ticket
- update
- event

### Why not center a heavy run model

A standalone heavy run model adds weight before the system needs it.
The simpler model is:

- `Ticket` stores the stable issue definition and latest status
- `Update` stores meaningful processing steps or outcomes
- `Event` stores state transitions and system activity

This matches the user's preference for "one problem with its current status and
solution history" while still keeping history intact.

## Key Finding 5: Queue Should Not Be the Center of Truth

Queue is execution-layer structure, not project understanding.

### Recommended position

- overview defines what the project is
- state defines what is happening now
- queue defines what aftercare work is pending

This prevents tickets from gradually becoming the accidental source of all
project truth.

## Minimal Information Architecture

### Stable view

- `OVERVIEW.md`

### Current view

- `STATE.md`

### Raw facts

- `tickets.jsonl`
- `history/scans/*`
- `history/updates/*`
- `history/events/*`

### Optional operational helpers

- queue snapshot file
- summary file

## Recommended File Shape For Phase 1

```text
.aftercare/
  OVERVIEW.md
  STATE.md
  tickets.jsonl
  history/
    scans/
    updates/
    events/
```

### Notes

- This is intentionally simpler than the current runtime layout
- Existing `runs/`, `packages/`, and `reports/` can remain for now, but Phase 1
  should define whether they are foundational or later-layer structures
- `OVERVIEW.md` and `STATE.md` should become first-class runtime artifacts

## Recommended Definitions

### Overview

Stable map. Should answer:

- what the project is
- what build shape it follows
- where truth sources live
- how delivery is structured
- what friction recurs
- what reading order a new session should follow

### State

Current situation. Should answer:

- current stage
- current focus
- queue snapshot
- current blockers
- latest signals
- next moves

### Ticket

Stable issue definition plus current resolution.

Minimal fields:

- id
- title
- status
- priority
- source
- context ref
- acceptance
- latest resolution

### Update

One meaningful change to a ticket's story.

Minimal fields:

- id
- ticket id
- created at
- kind
- summary
- evidence refs

### Event

System or lifecycle transition.

Minimal fields:

- id
- created at
- type
- ref id
- note

## Tradeoffs

### Option A: keep current queue-first runtime contract

Pros:
- aligns with already-written utility code
- faster to preserve current behavior

Cons:
- keeps Aftercare mentally centered on queueing
- makes scanner/overview feel secondary

### Option B: promote overview/state/history to the top of the protocol

Pros:
- matches the clarified product direction
- gives later phases a much cleaner foundation
- reduces coupling to any named build workflow

Cons:
- requires revising earlier repo docs and runtime contract wording

### Recommendation

Choose Option B in Phase 1, while preserving temporary compatibility with the
current queue utilities.

## Phase 1 Deliverables That Matter

To unblock later work, Phase 1 should leave behind:

1. canonical definitions for overview, state, history, queue, ticket, update, and event
2. a revised file protocol that reflects scanner-first thinking
3. a clear separation between raw facts and derived views
4. a stable reading order for new sessions
5. at least one planning artifact that explains how existing queue code should
   coexist with the newer model during transition

## Recommended Planning Angle

The planner should not treat Phase 1 as "implement scanner" or "implement queue."
It should treat Phase 1 as:

Define the durable operating model and align the repository to it.

That likely means separate plans for:

- information architecture and glossary
- runtime file protocol revision
- document boundary rewrites
- transition notes between current queue code and the new mental model

## Risks To Watch During Planning

- Rewriting too much implementation detail in a foundation phase
- Accidentally introducing tool-specific assumptions
- Letting `STATE.md` or queue files absorb stable-map responsibilities
- Keeping legacy runtime directories without clearly labeling their role

## RESEARCH COMPLETE

Phase 1 should produce a durable protocol and document boundary set that makes
Aftercare scanner-first, overview-led, state-aware, and history-preserving. The
planner should prioritize architectural clarity over new execution features.
