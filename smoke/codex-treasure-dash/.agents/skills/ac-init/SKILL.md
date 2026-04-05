---
name: ac-init
description: Initialize Aftercare explicitly. Use when the user invokes $ac-init or /ac-init, or wants a direct command-style way to create the .aftercare runtime in the current repo.
---

# ac-init

1. Read `../aftercare/SKILL.md` first and follow its runtime resolution and target repo rules.
2. Treat all user text after `$ac-init` or `/ac-init` as path hints or repo selection hints.
3. Run `init-repo` for the target repo.
4. Return the initialized root, the `.aftercare/` path, and the next recommended action.
