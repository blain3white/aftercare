<purpose>
Capture a post-build issue as a structured Aftercare ticket without polluting the main build context.
</purpose>

<required_reading>
Read:
- references/queue-principles.md
- references/file-protocol.md
- templates/ticket.md
</required_reading>

<process>

## 1. Validate Intake

Confirm:

- short title
- priority
- area
- optional project
- optional notes
- optional acceptance criteria

If the ticket is vague, tighten it before writing.

## 2. Normalize

Create a ticket record with:

- `status: queued`
- current timestamp
- default queue metadata

## 3. Persist

Append the ticket to `.aftercare/tickets.jsonl`.
Update `.aftercare/state.json` and `.aftercare/queue-view.json`.
Write append-only queue events to `.aftercare/history/events/`.
Keep compatibility logging in `.aftercare/logs/events.jsonl`.

## 4. Return

Report:

- created ticket id
- assigned priority
- whether an active ticket already exists
- recommended next step
</process>
