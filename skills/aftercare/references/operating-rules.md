# Aftercare Operating Rules

Core queue behavior:

- queue selection is `force_next -> P0 -> P1 -> P2 -> FIFO`
- only one ticket can be `in_progress`
- adding a new ticket never interrupts the active ticket
- `pick-next` only recommends
- `start <id>` is the explicit claim boundary
- `force-next <id>` promotes one queued ticket to be next without preempting active work
- `reopen <id>` sends a finished ticket back to `queued` for another pass
- `blocked`, `deferred`, and `cancelled` are excluded from automatic selection
- runtime commands use canonical names only; there are no short aliases

Canonical runtime files:

- `.aftercare/tickets.jsonl` is the queue truth source
- `.aftercare/state.json` and `.aftercare/queue-view.json` are derived views
- `.aftercare/STATE.md` is the operator-facing current view
- `.aftercare/history/events/events.jsonl` is append-only lifecycle history

Minimum default loop:

1. `add-ticket` whenever a new task appears
2. `run-loop`
3. `reopen <id>` if acceptance fails on the same issue
4. `run-loop` again
5. `sync-project`

Manual operator loop:

1. `list`
2. `pick-next`
3. `start <id>`
4. `done | block | defer | cancel`
5. `force-next <id>` when one queued item must become next
