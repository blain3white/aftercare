# Queue Principles

Queue behavior is important, but it is not the center of Aftercare.

The scanner establishes project understanding first. `OVERVIEW.md` explains the
stable map, `STATE.md` shows the current operational picture, and history keeps
the trajectory. The queue sits underneath that as execution-layer state.

## Position In The Model

- scanner output explains what the project is
- `OVERVIEW.md` anchors stable context
- `STATE.md` shows what needs attention now
- history preserves how the situation evolved
- queueing decides what to execute next inside the execution-layer

## Non-Preemptive Queue Rules

This queue is intentionally non-preemptive.

- new tickets may be added at any time
- only one ticket may be `in_progress`
- newly added tickets do not interrupt active work
- reordering happens when the active ticket leaves `in_progress`

## Recommendation Versus Claim

- `pick-next` is read-only
- `start <id>` is the explicit claim boundary
- a manual `start <id>` override is allowed, but should surface a warning when it bypasses the current top queued candidate

## Priority

- `P0`: broken, blocking, crashing, or incorrect behavior
- `P1`: important defect, failed acceptance, or visible regression
- `P2`: polish, micro-fix, copy, spacing, or low-risk cleanup

## Selection Rules

1. Pick `queued` tickets only.
2. Sort by priority: `P0` before `P1` before `P2`.
3. Break ties with FIFO on `created_at`.
4. Ignore `blocked`, `deferred`, and `cancelled`.
5. Respect explicit dependencies when they are present.

## Status Semantics

- `queued`: ready to be considered
- `in_progress`: currently active
- `blocked`: cannot continue without input, dependency, or a risk decision
- `done`: resolved and minimally verified
- `deferred`: intentionally postponed
- `cancelled`: closed without execution

## Boundary Rules

- A ticket describes the issue and its latest status.
- Updates capture meaningful progress and evidence.
- Events capture lifecycle or system transitions.
- Queue views are supporting summaries, not the system's deepest truth.

## Practical Consequence

If a reader cannot understand the project without opening the queue, the model
has drifted. The queue should answer "what should we handle next," not "what is
this project."
