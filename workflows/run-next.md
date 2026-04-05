<purpose>
Use the queue's current recommendation as a transitional execution helper,
claim it explicitly, and record a simulated result.
</purpose>

<required_reading>
Read:
- references/queue-principles.md
- references/file-protocol.md
- templates/context-package.md
- templates/run-result.md
</required_reading>

<process>

## 1. Select Ticket

Read the next ticket recommendation using the queue rules:

1. queued only
2. highest priority first
3. FIFO within same priority

If an active ticket already exists, do not preempt it.
If none exist, exit cleanly.

## 2. Claim Ticket

Use the explicit queue-claim boundary before simulating work.

## 3. Package Context

Create `.aftercare/packages/<ticket-id>-context.json` with:

- goal
- context refs
- acceptance criteria
- constraints
- executor family
- execution profile

## 4. Route Execution

This command remains a transitional helper. It is not the Phase 02 design
center, and it should not redefine queue semantics.

## 5. Record Result

Write a run record under `.aftercare/runs/`.
Update ticket status to `done` or `blocked`.
Refresh aggregate state.

## 6. Return

Report:

- ticket id
- executor family
- result
- validation
- follow-up if blocked
</process>
