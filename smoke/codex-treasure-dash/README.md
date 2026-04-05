# Codex Treasure Dash

Codex Treasure Dash is the smallest real end-to-end Aftercare smoke demo in this repository.

This folder is a regular checked-in example inside the main Aftercare repo, not a separate git repository.

It demonstrates four things at once:

- a tiny browser game that is easy to understand and modify
- a project-local Codex skill bundle install at `./.agents/skills/`
- generated Aftercare state under `./.aftercare/`
- a completed queue flow with real tickets, fixes, and summary recovery

## Run The Demo

```bash
npm start
```

Then open [http://127.0.0.1:4173](http://127.0.0.1:4173).

## Useful Aftercare Commands

```bash
npm run aftercare:list
npm run aftercare:pick-next
npm run aftercare:summary
npm run aftercare:help
npm run aftercare:sync-project
```

## What This Demo Already Proved

The queue flow was exercised with three real tickets:

1. `AC-0001` reset score on restart
2. `AC-0002` prevent timer stacking on repeated restart
3. `AC-0003` prevent page scroll on arrow-key movement

The resulting state now lives in:

- `./.aftercare/tickets.jsonl`
- `./.aftercare/history/events/events.jsonl`
- `./.planning/AFTERCARE-SUMMARY.md`

## Why This Sample Matters

This demo shows the intended Aftercare operating contract:

- read truth directly from files
- mutate queue state through the runtime
- let new tickets arrive while another ticket is active
- recover a clean project summary after the queue is drained
