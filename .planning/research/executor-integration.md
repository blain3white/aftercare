# Research: Executor Integration Notes

Date: 2026-04-04

## Goal

Allow Aftercare to orchestrate multiple skill families without giving queue
ownership to any one of them.

## Integration Thesis

Aftercare should own:

- ticket truth
- queue ordering
- task packaging
- run recording
- summary generation

External skill families should own:

- execution style
- specialized tooling
- validation style

## Candidate Families

### GSD

Best fit for:

- code-centric follow-up repair
- structured project-aware work
- changes that need to stay close to `.planning/`

### gstack

Best fit for:

- QA
- browser flows
- design review
- deployment-related aftercare

### superpowers-style skills

Best fit for:

- creative refinement
- generative polish
- post-build enhancement tasks that are not pure bug fixes

## Design Constraint

The queue must remain stable even if a given executor family is unavailable.
That implies file-based truth, family tags, and graceful fallback.
