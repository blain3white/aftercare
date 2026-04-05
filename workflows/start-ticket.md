<purpose>
Explicitly claim a queued ticket into `in_progress` without executing work.
</purpose>

<required_reading>
Read:
- references/queue-principles.md
- references/file-protocol.md
</required_reading>

<process>

## 1. Resolve Ticket

Find the requested ticket in `.aftercare/tickets.jsonl`.

## 2. Guard The Queue

If another ticket is already `in_progress`, reject the claim and report the
active ticket plus the current top queued candidate.

## 3. Claim Explicitly

Move the requested queued ticket to `in_progress`.

If it is not the current top queued candidate, allow the claim but return a
warning that a manual override was used.

## 4. Persist

Rewrite `tickets.jsonl`, refresh derived state, and append a durable queue event
under `history/events`.
</process>
