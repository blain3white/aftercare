# Context Package Template

Template for `.aftercare/packages/<ticket-id>-context.md`.

<template>

```markdown
# Aftercare Context Package

## Ticket

- ID: AC-0001
- Title: Fix mobile CTA wrapping on narrow screens
- Priority: P1
- Area: ui
- Executor family: gsd
- Execution profile: repair

## Goal

Fix the mobile CTA so it does not wrap on narrow screens.

## Context Refs

- src/pages/example.tsx
- .planning/STATE.md

## Acceptance

- CTA stays on one line at 390px width
- Desktop layout is unchanged

## Constraints

- Do not change desktop layout
- Keep typography unchanged

## Boundaries

- Do not refactor unrelated layout primitives
```

</template>

<guidelines>

- Packages are for execution and review, so Markdown is preferred
- Keep packages short and scoped to one ticket
- Do not dump full chat history into the package

</guidelines>
