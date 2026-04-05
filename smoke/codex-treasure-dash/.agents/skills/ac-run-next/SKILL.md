---
name: ac-run-next
description: Run the next Aftercare ticket explicitly. Use when the user invokes $ac-run-next or /ac-run-next, or wants a direct command-style way to execute the transitional run-next helper.
---

# ac-run-next

1. Read `../aftercare/SKILL.md` first and follow its runtime resolution and queue rules.
2. Run `run-next`, preserving any explicit `simulate`, `summary`, or root hints from the user.
3. Return the run id, ticket id, outcome, and next queued candidate.
