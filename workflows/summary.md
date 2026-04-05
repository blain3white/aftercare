<purpose>
Produce a compact operational summary of current Aftercare queue state and recent runs.
</purpose>

<required_reading>
Read:
- references/file-protocol.md
- templates/summary.md
</required_reading>

<process>

## 1. Gather

Read:

- `.aftercare/state.json`
- latest run records
- latest queue state

## 2. Summarize

Return:

- counts
- next candidate
- active ticket
- recent completed ids
- blocked ids
- deferred ids
</process>
