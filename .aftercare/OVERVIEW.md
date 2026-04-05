# OVERVIEW

## What This Project Is

This repository is building Aftercare itself: a post-build operating layer for
stabilization, cleanup, and follow-through work that should stay outside the
main build flow.

## Build Shape

- hybrid
- The repo's own construction flow is roadmap-driven because it is developed in
  planned phases under `.planning/`.
- The runtime it is defining is pipeline-aware because post-build work will be
  scanned, normalized, queued, and handed off in small execution slices.

## Delivery Topology

- Product definition and roadmap live under `.planning/`.
- Canonical protocol and model references live under `references/`.
- Reusable artifact shapes live under `templates/`.
- Runtime compatibility behavior lives in `bin/` and `tests/`.
- Dogfood aftercare runtime artifacts live under `.aftercare/`.

## Canonical Truth Sources

The canonical truth sources for this repo are:

- `.planning/PRD.md` for product definition
- `.planning/ROADMAP.md` for phase order and goals
- `.planning/STATE.md` for the current build status of the repo itself
- `references/information-architecture.md` for the stable operating model
- `references/file-protocol.md` for the `.aftercare/` contract

## Truth Hierarchy

- Foundational:
  `.planning/PRD.md`, `.planning/ROADMAP.md`,
  `references/information-architecture.md`,
  `references/file-protocol.md`, `.aftercare/OVERVIEW.md`,
  `.aftercare/STATE.md`, `tickets.jsonl`, and `history/`
- Derived:
  `state.json`, `queue-view.json`, and summary reports
- Transitional:
  `runs/`, `packages/`, and `logs/events.jsonl` remain compatible helpers while
  history-first storage expands

## Recurring Friction

- Early versions of post-build tooling tend to collapse everything into queue
  mechanics too early.
- Cleanup work drifts back into the main build context unless boundaries are
  explicit.
- Runtime compatibility helpers can accidentally become the mental model unless
  overview, state, and history stay first-class.

## Structural Gaps

- Scanner output is still lightweight and not yet persisted as first-class scan
  records.
- Queue tooling exists, but the broader command surface and wrapper layer are
  still thin.
- History directories are scaffolded before richer update and event protocols
  are fully exercised.

## Recommended Reading Order

1. `.planning/PRD.md`
2. `references/information-architecture.md`
3. `references/file-protocol.md`
4. `.planning/STATE.md`
5. `.aftercare/STATE.md`
