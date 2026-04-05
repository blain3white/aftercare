---
name: ac-reopen
description: Reopen an Aftercare ticket explicitly. Use when the user invokes $ac-reopen or /ac-reopen, or wants to send a finished ticket back into the queue because acceptance failed on the same issue.
---

# ac-reopen

1. Read `../aftercare/SKILL.md` first and follow its runtime resolution and queue rules.
2. Treat all user text after `$ac-reopen` or `/ac-reopen` as ticket-id plus reopen context.
3. Use an explicit ticket id whenever available; if no ticket id can be recovered, explain that this explicit command needs one.
4. Run `reopen <id>`.
5. If the user asks to make it next, include `--force-next true`.
6. Explain that reopen is the preferred path when the same issue failed acceptance and needs another pass.
