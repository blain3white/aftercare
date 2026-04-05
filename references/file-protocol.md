# File Protocol

Aftercare runtime state lives in `.aftercare/`.

## Foundational Contract

The foundational contract is scanner-first and overview-led:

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

## Foundational Artifacts

### `.aftercare/OVERVIEW.md`

Stable map of the project.

This is where a new session should learn:

- what the project is
- what build shape it follows
- what files are canonical truth sources
- how to read the project in the right order

### `.aftercare/STATE.md`

Current operational view.

This is where a new session should learn:

- current focus
- queue snapshot
- current blockers
- latest signals
- next moves

### `.aftercare/history/`

Append-only trajectory storage.

Recommended shape:

- `history/scans/` for scan records
- `history/updates/` for meaningful ticket progress
- `history/events/` for lifecycle or system transitions
- `history/events/events.jsonl` as the simplest append-only queue-event stream

### `.aftercare/tickets.jsonl`

Relatively stable ticket definitions plus their latest known status.

## Truth Hierarchy

1. Raw facts
   Tickets and append-only history records.

2. Derived views
   `OVERVIEW.md` and `STATE.md`, built from raw facts plus scanner synthesis.

3. Execution helpers
   Queue snapshots, reports, packages, and compatibility outputs.

## Derived And Transitional Helpers

The current milestone preserves several compatibility helpers. They are useful,
but they are not foundational truth:

- `state.json` is a derived aggregate snapshot
- `queue-view.json` is a derived queue grouping
- `runs/` is a transitional execution record area
- `packages/` is a transitional context handoff area
- `reports/` is a derived reporting area
- `logs/events.jsonl` is a transitional compatibility path while `history/`
  becomes first-class

Use them to keep milestone-one queue tooling working, but do not treat them as
the primary model.

## Compatibility Goal

An executor should be able to work from a small package of truth:

1. the stable overview
2. the current state
3. the ticket
4. the relevant history or evidence references
5. the relevant repository files
