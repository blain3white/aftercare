---
name: ac-pick-next
description: Pick the next Aftercare ticket explicitly. Use when the user invokes $ac-pick-next or /ac-pick-next, or wants the next candidate without claiming it.
---

# ac-pick-next

1. Read `../aftercare/SKILL.md` first and follow its runtime resolution and queue rules.
2. Run `pick-next`.
3. Report whether the result is blocked by an active ticket, whether the queue is empty, and whether selection mode is `forced_next` or `priority_fifo`.
