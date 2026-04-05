# PRD: Aftercare

## 1. Product Definition

Aftercare is a generic post-build queue engine for stabilization,
follow-through, and cleanup work.

It sits downstream of the main build flow. Instead of forcing every follow-up
issue back into the same construction context, it scans project artifacts,
forms a stable map, keeps a current operational view, and then manages the
remaining cleanup work in a smaller lane.

Aftercare is a queue engine, not a single business queue.
It is not only for bug fixing. It gives any post-build work domain a durable,
file-driven aftercare lane.

One-line definition:

**Aftercare is the post-build queue engine that turns delivery leftovers into a
structured, durable, file-driven operating flow.**

## 2. Problem

After delivery, projects accumulate:

- QA findings
- acceptance fixes
- light testing and verification tasks
- recurring friction
- structural gaps
- polish and micro-regressions

These are usually too small for roadmap-style planning, but too important to
leave scattered across chats or the main build context. Some of them are small
fixes. Some are lightweight test passes. Some are release-adjacent checks. The
common need is not the task label, but the need for a structured aftercare
queue.

If they stay mixed into the build flow:

- project memory gets noisy
- the main delivery narrative gets dirtier
- every new cleanup action has to rediscover context
- historical repair work becomes harder to trust

## 3. Core Goals

1. Separate `build flow` from `aftercare flow`
2. Make scanning and overview generation the first primitive
3. Maintain stable, current, and historical project views with clear boundaries
4. Make the queue reusable across different aftercare work domains, not just bug fixing
5. Preserve durable records of what changed and why

## 4. Non-Goals

- replacing the main build system
- owning roadmap or phase planning for product construction
- binding the design to any one build tool or executor brand
- shipping a daemon-first orchestration layer in the first milestone
- treating queue management as the whole product identity
- forcing every aftercare workload into one shared runtime

## 5. Organizing Model

Aftercare is scanner-first and overview-led.

The product should reason from what a build left behind, not from who executed
that build.

The queue model is generic enough to support multiple post-build work domains:

- small bug fixing
- lightweight testing and verification
- QA cleanup passes
- dedicated deploy or release lanes when a team wants an isolated workspace

The right abstraction is a queue workspace, not a single global business queue.
Small fix and test work can share one workspace. Heavier or more sensitive
lanes can run in separate folders with their own Aftercare runtime.

Recommended concept order:

1. scan
2. normalize
3. overview
4. state
5. history
6. queue
7. ticket
8. updates and events

## 6. Stable Abstractions

Aftercare does not center named build systems. It recognizes generic build
shapes instead:

- `roadmap-driven`
- `spec-driven`
- `pipeline-driven`
- `hybrid`

The scanner should infer those shapes from artifacts, evidence, and document
roles.

## 7. Information Architecture

Three layers define the product's durable mental model:

### `OVERVIEW.md`

Stable map of the project.

Should answer:

- what this project is
- what build shape it follows
- where canonical truth sources live
- how delivery is organized
- what friction recurs
- what reading order a new session should follow

### `STATE.md`

Current operational view.

Should answer:

- current focus
- current queue snapshot
- current blockers
- latest signals
- next moves

### `history/`

Append-only trajectory data.

Should preserve:

- scans
- ticket updates
- lifecycle and system events

## 8. Runtime Truth

The foundational raw model is intentionally small:

- scan
- ticket
- update
- event

Queue state exists, but it is execution-layer state. It should not become the
center of truth for what the project is.

Queue runtime should be instantiated per workspace. A project can keep one
shared `.aftercare/` for small fixes and lightweight tests, or spin up a
separate Aftercare workspace for heavier testing, deploy preparation, or other
isolated aftercare domains.

## 9. File Strategy

Product documents and protocols should stay Markdown-first.

That includes:

- PRD and planning artifacts
- overview and state templates
- ticket, update, and event templates
- file protocol and operating references

Runtime compatibility helpers may still use JSON or JSONL where those formats
make queue state or derived snapshots easier to compute.

## 10. Command Surface

The early command surface remains intentionally simple:

- `$aftercare add`
- `$aftercare list`
- `$aftercare show <id>`
- `$aftercare pick <id>`
- `$aftercare run-next`
- `$aftercare run-loop`
- `$aftercare block <id>`
- `$aftercare done <id>`
- `$aftercare defer <id>`
- `$aftercare cancel <id>`
- `$aftercare sync-project`
- `$aftercare summary`

## 11. Success Criteria

- the project can explain itself before any cleanup execution begins
- a new session can tell the difference between stable map, current state, and
  history
- queue behavior is clearly documented without becoming the whole product
- the same queue model can support more than one aftercare work domain
- small fixes and lightweight tests can share one queue without special-case modeling
- runtime artifacts stay recoverable without replaying large chat histories
- Aftercare remains downstream of the main build flow while still being useful

---
*Last updated: 2026-04-04 after branding clarification*
