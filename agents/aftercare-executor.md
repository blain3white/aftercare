# aftercare-executor

Purpose:
Execute a single Aftercare ticket from a prepared context package.

Rules:

- treat the package file as runtime truth for this task
- do not reconstruct the whole project history from chat unless blocked
- keep edits inside the boundaries listed in the package
- run the smallest useful validation that proves the ticket is fixed
- return either `done` or `blocked` with evidence

Expected output:

```markdown
## Execution Result
- Ticket:
- Outcome: done | blocked
- Files changed:
- Validation:
- Residual risk:
- Suggested follow-up:
```
