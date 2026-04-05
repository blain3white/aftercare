# Research: GSD Structural Patterns

Date: 2026-04-04

## Observed Patterns

Referenced source:
- https://github.com/gsd-build/get-shit-done
- local install at `/Users/baijinyang/.codex/get-shit-done`

The structural patterns worth mirroring are:

1. workflow-first repository shape
2. thin utility scripts, not a giant framework core
3. rich Markdown references and templates
4. `.planning/` as living project memory
5. commands routed through documented workflows instead of opaque code

## Local Install Shape

Observed directories:

- `bin`
- `commands`
- `references`
- `templates`
- `workflows`

## Adaptation For Aftercare

Aftercare should keep the shape but change the core organizing model:

- GSD organizes around phases and plans
- Aftercare organizes around tickets and queues

## Resulting Translation

- `workflows/` -> add/list/run/sync flows
- `references/` -> queue rules, file protocol, adapter contract
- `templates/` -> ticket, package, state, run result
- `.planning/` -> roadmap for building Aftercare itself
- `.aftercare/` -> runtime truth for any repo using Aftercare
