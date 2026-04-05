<purpose>
Apply a manual state transition to a ticket without executing work.
</purpose>

<required_reading>
Read:
- references/queue-principles.md
- references/file-protocol.md
</required_reading>

<process>

## 1. Resolve Ticket

Find the ticket by id.

## 2. Transition

Apply one of:

- blocked
- done
- deferred
- cancelled

Validate that the transition is legal for the ticket's current state.
Update timestamps and any optional reason.

## 3. Persist

Rewrite `tickets.jsonl`, refresh aggregate state, and append queue events under
`history/events` while preserving compatibility logging.
</process>
