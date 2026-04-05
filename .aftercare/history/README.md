# History

This directory is the append-only trajectory layer for this repository's
aftercare runtime.

- `scans/` is reserved for scan outputs and normalized snapshots.
- `updates/` is reserved for meaningful ticket progress and resolution records.
- `events/` is reserved for lifecycle and system events.

During Phase 1, queue-era helpers such as `runs/`, `packages/`, and
`logs/events.jsonl` remain transitional compatibility artifacts while the
history-first model becomes the primary contract.
