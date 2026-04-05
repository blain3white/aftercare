---
name: ac-cancel
description: Cancel an Aftercare ticket explicitly. Use when the user invokes $ac-cancel or /ac-cancel, or wants a direct command-style way to cancel a ticket.
---

# ac-cancel

1. Read `../aftercare/SKILL.md` first and follow its runtime resolution and queue rules.
2. Recover the ticket id from the invocation text. If no id is present but exactly one ticket is `queued` or `in_progress`, you may use that ticket.
3. Run `cancel <id>` with the user's reason when present.
4. Return the updated ticket status and the next queued candidate.
