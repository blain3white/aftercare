---
name: ac-run-loop
description: Run the Aftercare loop explicitly. Use when the user invokes $ac-run-loop or /ac-run-loop, or wants a direct command-style way to keep running until the queue is empty or blocked.
---

# ac-run-loop

1. Read `../aftercare/SKILL.md` first and follow its runtime resolution and queue rules.
2. Run `run-loop`, preserving any explicit `simulate`, `max-runs`, or root hints from the user.
3. Return completed runs, blocked runs, remaining queued count, and any stop reason.
