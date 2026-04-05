# Aftercare Command Surface

Public commands planned for the first milestone:

- `$aftercare add`
- `$aftercare list`
- `$aftercare show <id>`
- `$aftercare pick-next`
- `$aftercare start <id>`
- `$aftercare force-next <id>`
- `$aftercare reopen <id>`
- `$aftercare run-next`
- `$aftercare run-loop`
- `$aftercare block <id>`
- `$aftercare done <id>`
- `$aftercare defer <id>`
- `$aftercare cancel <id>`
- `$aftercare sync-project`
- `$aftercare summary`
- `$aftercare help`

Recommended user path:

- simple default: `add -> run-loop -> reopen if needed -> sync-project`
- manual control: `list -> pick-next -> start -> done/block/defer/cancel`

Explicit skill mapping:

- `init-repo` -> `$ac-init`
- `add-ticket` -> `$ac-add`
- `list` -> `$ac-list`
- `show` -> `$ac-show`
- `pick-next` -> `$ac-pick-next`
- `start` -> `$ac-start`
- `force-next` -> `$ac-force-next`
- `reopen` -> `$ac-reopen`
- `block` -> `$ac-block`
- `done` -> `$ac-done`
- `defer` -> `$ac-defer`
- `cancel` -> `$ac-cancel`
- `run-next` -> `$ac-run-next`
- `run-loop` -> `$ac-run-loop`
- `summary` -> `$ac-summary`
- `sync-project` -> `$ac-sync`
- `help` -> `$ac-help`

On slash-capable hosts, these may also be rendered as `/ac-add`, `/ac-list`, and similar names.

Workflow mapping:

- `add` -> [`workflows/add-ticket.md`](../../workflows/add-ticket.md)
- `list` -> [`workflows/list-queue.md`](../../workflows/list-queue.md)
- `show` -> [`workflows/show-ticket.md`](../../workflows/show-ticket.md)
- `pick-next` -> derived runtime selection rule
- `start` -> [`workflows/start-ticket.md`](../../workflows/start-ticket.md)
- `force-next` -> derived runtime selection override
- `reopen` -> [`workflows/reopen-ticket.md`](../../workflows/reopen-ticket.md)
- `block/done/defer/cancel` -> [`workflows/set-ticket-status.md`](../../workflows/set-ticket-status.md)
- `run-next` -> [`workflows/run-next.md`](../../workflows/run-next.md)
- `run-loop` -> [`workflows/run-loop.md`](../../workflows/run-loop.md)
- `sync-project` -> [`workflows/sync-project.md`](../../workflows/sync-project.md)
- `summary` -> [`workflows/summary.md`](../../workflows/summary.md)
- `help` -> [`workflows/help.md`](../../workflows/help.md)
