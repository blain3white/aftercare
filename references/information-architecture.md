# Information Architecture

Aftercare is a generic post-build operating layer. It should explain what a
project becomes after a build leaves behind artifacts, follow-up work, and
evidence.

The model is artifact-driven rather than tool-driven.

## Core Principle

Design around what the build leaves behind:

1. scan first
2. normalize second
3. queue third
4. history fourth
5. execution handoff last

This keeps the product stable even when the build system changes.

## Build Shape Vocabulary

Aftercare reasons about the project through generic build shapes:

- `roadmap-driven`
- `spec-driven`
- `pipeline-driven`
- `hybrid`

These shapes should be inferred from artifacts and document roles, not from
named executor brands.

## Stable, Current, And Historical Views

### `OVERVIEW.md`

`OVERVIEW.md` is the stable map.

Use it for information that should still be true next week:

- what the project is
- how delivery is organized
- where canonical truth lives
- what friction recurs
- how a new session should read the repo

Do not put transient blockers or current queue details here.

### `STATE.md`

`STATE.md` is the current operational view.

Use it for information that changes often:

- current focus
- queue snapshot
- current blockers
- latest signals
- next moves

### `HISTORY/*`

`HISTORY/*` is append-only trajectory storage.

Use it to preserve:

- scans
- updates
- events

History explains how the current state emerged without polluting the stable map.

## Raw Facts Versus Derived Views

The model works best when raw facts and derived views are separated.

### Raw facts

- tickets
- scans
- updates
- events

### Derived views

- `OVERVIEW.md`
- `STATE.md`

### Execution-layer helpers

- queue snapshots
- reports
- execution packages
- compatibility run logs

Queue state is execution-layer state. It helps decide what to do next, but it
should not replace the stable understanding of the project.

## Required Scanner Outputs

The scanner should identify:

- canonical truth sources
- build-shape evidence
- recurring friction
- structural gaps
- recommended reading order

Those outputs should be enough to generate a usable `OVERVIEW.md` before any
ticket execution starts.

## Reading Order

A new session should be able to read in this order:

1. `OVERVIEW.md`
2. `STATE.md`
3. the most relevant ticket
4. the most relevant history records
5. the relevant repository files

## Practical Boundary

If an operator has to open the queue before they can explain what the project
is, the information architecture is upside down.
