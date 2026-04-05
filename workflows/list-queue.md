<purpose>
Display the current queue state in a compact, operator-friendly shape.
</purpose>

<required_reading>
Read:
- references/queue-principles.md
- references/file-protocol.md
</required_reading>

<process>

## 1. Load State

Read:

- `.aftercare/tickets.jsonl`
- `.aftercare/state.json`
- `.aftercare/queue-view.json`
- `.aftercare/STATE.md`

## 2. Render

Group by:

- counts by status
- current `in_progress`
- queued `P0 / P1 / P2`
- top queued candidate
- `blocked`
- `deferred`
- recent `done`

## 3. Return

Return only the queue view. Do not drift into broad project analysis.
</process>
