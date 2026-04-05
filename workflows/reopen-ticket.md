<purpose>
Return an existing ticket to the queue when the same issue needs another pass.
</purpose>

<required_reading>
Read:
- references/queue-principles.md
- references/file-protocol.md
</required_reading>

<process>

## 1. Resolve Ticket

Find the requested ticket in `.aftercare/tickets.jsonl`.

## 2. Validate Reopen

Allow reopen when the ticket is currently:

- done
- blocked
- deferred
- cancelled

Do not reopen a ticket that is already queued or in progress.

## 3. Requeue

Move the ticket back to `queued`.
If the user explicitly asks to make it next, set `force-next` at the same time.

## 4. Persist

Rewrite `tickets.jsonl`, refresh derived state, and append durable queue events
under `history/events`.
</process>
