---
name: ac-show
description: Show one Aftercare ticket explicitly. Use when the user invokes $ac-show or /ac-show, or wants a direct command-style way to inspect a specific ticket.
---

# ac-show

1. Read `../aftercare/SKILL.md` first and follow its runtime resolution and target repo rules.
2. Treat all user text after `$ac-show` or `/ac-show` as ticket-id context.
3. Use an explicit ticket id whenever available; if no ticket id can be recovered, explain that this explicit command needs one.
4. Run `show <id>` and return the ticket snapshot with a short interpretation.
