---
name: ac-sync
description: Sync Aftercare summary back into project memory explicitly. Use when the user invokes $ac-sync or /ac-sync, or wants a direct command-style way to regenerate the project summary output.
---

# ac-sync

1. Read `../aftercare/SKILL.md` first and follow its runtime resolution and target repo rules.
2. Run `sync-project`, preserving any explicit output-path hint from the user.
3. Return the report path, output path, counts, and next ticket id.
