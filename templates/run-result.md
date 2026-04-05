# Run Result Template

Template for `.aftercare/runs/<run-id>.md`.

<template>

```markdown
# Aftercare Run Result

## Identity

- Run ID: AC-RUN-2026-0001
- Ticket ID: AC-0001
- Outcome: done
- Mode: simulated

## Execution

- Executor family: gsd
- Execution profile: repair
- Started: 2026-04-04T10:35:00+08:00
- Finished: 2026-04-04T10:40:00+08:00

## Validation

- Simulated execution completed

## Files

- src/pages/example.tsx

## Summary

Mobile CTA no longer wraps at 390px width.

## Residual Risk

No automated viewport test yet.
```

</template>

<guidelines>

- Keep the Markdown result human-readable
- Pair it with the structured JSON run record for machine reads
- Always include outcome and validation

</guidelines>
