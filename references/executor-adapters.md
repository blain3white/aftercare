# Executor Adapters

Aftercare does not assume every cleanup task should be handled by the same skill
family. Instead it routes tickets through an executor adapter.

## Adapter Contract

Every adapter should be able to answer:

- what kind of task is this
- what minimum context does it need
- what output shape will it return
- how does it prove completion or blockage

## Recommended Executor Families

### `gsd`

Use for:

- code repair
- follow-up implementation
- structured file-based project work
- anything that should stay close to existing project state

### `gstack`

Use for:

- QA passes
- design review and polish
- deploy-adjacent cleanup
- browser-driven repro and verification

### `superpowers`

Use for:

- creative refinement
- post-build enhancement or regeneration
- high-leverage content, UI, or design aftercare

### `custom`

Use for repo-local or organization-specific skills.

## Ticket Fields

Recommended adapter fields:

- `executor_family`
- `execution_profile`
- `context_refs`
- `acceptance`

## Design Rule

Aftercare owns queueing, truth, packaging, and summaries.
Adapters own execution style.
