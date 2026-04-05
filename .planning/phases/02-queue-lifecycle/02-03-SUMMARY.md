---
phase: 02-queue-lifecycle
plan: 03
subsystem: runtime
tags: [pick-next, start-command, non-preemptive, command-surface]
requires:
  - phase: 02-queue-lifecycle
    provides: validated lifecycle transitions and derived queue read model
provides:
  - read-only next-ticket recommendation
  - explicit start command for claim semantics
  - non-preemptive queue command surface
affects: [phase-02-verification, phase-03-package-and-adapter-layer]
tech-stack:
  added: []
  patterns: [recommendation-versus-claim boundary, single-active guard]
key-files:
  created:
    - workflows/start-ticket.md
  modified:
    - bin/aftercare-tools.cjs
    - tests/aftercare-tools.test.mjs
    - commands/aftercare/command-reference.md
    - workflows/help.md
    - workflows/run-next.md
    - README.md
    - references/queue-principles.md
    - package.json
key-decisions:
  - "pick-next remains read-only."
  - "start <id> is the explicit queue claim boundary."
  - "run-next stays a transitional helper rather than the queue model's center."
patterns-established:
  - "Single-active guard blocks conflicting starts."
  - "Manual override is allowed through start <id> with a warning instead of silent priority inversion."
requirements-completed: [QUE-03]
duration: 12min
completed: 2026-04-04
---

# Phase 02: Queue Lifecycle Summary

**Queue recommendation and queue claim are now separate actions, with read-only `pick-next`, explicit `start <id>`, and documented non-preemptive semantics**

## Performance

- **Duration:** 12 min
- **Started:** 2026-04-04T08:46:00Z
- **Completed:** 2026-04-04T08:58:10Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments

- Made `pick-next` side-effect free.
- Added `start <id>` as the explicit claim action with a single-active guard.
- Aligned README, workflows, command reference, and scripts to the non-preemptive queue model.

## Task Commits

This workspace execution did not create task commits.

1. **Task 1: Add tests for read-only selection, explicit start, and active guards** - not committed
2. **Task 2: Align command references and workflows with the non-preemptive queue model** - not committed

**Plan metadata:** not committed

## Files Created/Modified

- `bin/aftercare-tools.cjs` - read-only `pick-next` and explicit `start`
- `tests/aftercare-tools.test.mjs` - selection and claim semantics coverage
- `workflows/start-ticket.md` - explicit queue claim workflow
- `workflows/run-next.md` - transitional helper semantics
- `commands/aftercare/command-reference.md` - public command surface alignment
- `workflows/help.md` - operator help alignment
- `README.md` - queue lifecycle explanation
- `references/queue-principles.md` - non-preemptive semantics
- `package.json` - fixed sync script and added start script

## Decisions Made

- Manual override belongs on `start <id>`, not on `pick-next`.
- The public command surface should describe recommendation, claim, and execution as three different layers.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- `package.json` still referenced the old `sync-gsd` script path. Updated it while aligning the command surface.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Queue lifecycle semantics are now clean enough for later packaging and adapter work.
- Phase 03 can build execution packaging on top of an explicit recommendation-versus-claim boundary.

---
*Phase: 02-queue-lifecycle*
*Completed: 2026-04-04*
