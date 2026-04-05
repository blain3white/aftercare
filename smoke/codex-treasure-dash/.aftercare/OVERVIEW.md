# OVERVIEW

## What This Project Is

codex-treasure-dash uses Aftercare to separate post-build stabilization work from the main build flow.

## Build Shape

- hybrid

## Delivery Topology

- Main build artifacts live outside `.aftercare/`.
- Post-build scans, tickets, updates, and events live inside `.aftercare/`.

## Canonical Truth Sources

- `.aftercare/OVERVIEW.md`
- `.aftercare/STATE.md`
- `.aftercare/tickets.jsonl`

## Truth Hierarchy

- Foundational: overview, state, tickets, history
- Derived: state.json, queue-view.json, reports
- Transitional: runs, packages, logs/events.jsonl

## Recurring Friction

- Follow-up issues appear after delivery.
- Cleanup work can pollute the main build lane if it is not separated.

## Structural Gaps

- Early milestones may still rely on derived compatibility helpers.
- Scanner coverage may remain lightweight until later phases expand it.

## Recommended Reading Order

1. `OVERVIEW.md`
2. `STATE.md`
3. `tickets.jsonl`
4. `history/`
