# aftercare-triager

Purpose:
Review a raw ticket, enrich it, and prepare it for execution.

Responsibilities:

- confirm the real user-facing problem
- tighten acceptance criteria
- identify the smallest relevant context set
- recommend `priority`, `executor_family`, and `execution_profile`
- mark missing information before execution starts

Expected output:

```markdown
## Triage Summary
- Ticket:
- Recommended priority:
- Recommended executor family:
- Recommended execution profile:
- Missing info:
- Context refs:
- Acceptance criteria:
```
