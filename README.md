English | [简体中文](./README.zh-CN.md)

# Aftercare

Aftercare is a post-build operating layer for stabilization, cleanup, and
follow-through work.

It takes the messy work that appears after delivery and moves it into a
smaller, cleaner, file-driven operating layer, so the main build flow can stay
focused on building instead of endless cleanup.

Aftercare is a queue engine, not a single business queue.
It is not only for bug fixing. It gives a work domain a reusable post-build
queue model for cleanup, verification, and follow-through work.

## Why It Exists

After delivery, projects keep producing small but important follow-up work:

- QA findings
- acceptance fixes
- polish gaps
- missing validation
- cleanup tasks that are too small for full roadmap planning

If that work stays inside the main build context, the main delivery story gets
noisy and historical state becomes harder to trust.

Aftercare exists to separate that downstream work into a smaller, cleaner,
durable lane.

That lane can be used for:

- small fixes
- lightweight tests and verification
- code review follow-up
- deployment or release tasks
- dedicated release or deploy workspaces when a team wants isolation

## How It Works

Aftercare is artifact-driven.
It does not start from "which tool executed the build".
It starts from "what the build left behind".

Its organizing order is:

1. scan
2. normalize
3. overview
4. state
5. history
6. queue
7. execution handoff

This keeps project truth anchored in files instead of long chat history.

The key idea is that Aftercare is reusable across workspaces.
One workspace might combine small bug fixes and light tests inside a single
project queue. Another workspace might exist only for heavier testing or a
separate release lane. The model stays the same; the work domain changes.

## Read/Write Contract

Aftercare uses a split operating model:

- read project truth directly from files
- mutate queue state through the bundled runtime
- keep analysis flexible without making state writes ambiguous

Direct-read files usually include:

- `.aftercare/OVERVIEW.md`
- `.aftercare/STATE.md`
- `.aftercare/tickets.jsonl`
- `.aftercare/history/events/events.jsonl`
- related code, docs, and planning artifacts

Use the runtime for `init-repo`, ticket state transitions, `summary`, and
`sync-project`.

## What Works Today

The current version already has a real queue-lifecycle loop:

- initializes `.aftercare/` runtime files
- maintains `.aftercare/STATE.md`
- uses `tickets.jsonl` as the canonical queue store
- accepts new tickets at any time without interrupting active work
- supports one shared queue for `fix`, `test`, `review`, and `deploy` tickets
- recommends the next ticket using `force-next > P0 > P1 > P2 + FIFO`
- enforces a single-active model
- uses `start <id>` as the explicit claim boundary
- supports `force-next <id>` and `add-ticket --force-next true` as non-preemptive queue overrides
- supports manual transitions: `blocked`, `done`, `deferred`, `cancelled`
- records append-only lifecycle events
- projects operator-friendly queue views
- writes summary output back into project memory
- provides `run-next` and `run-loop` as transitional execution helpers

It already supports a practical shared-lane pattern:

- `fix`, `test`, `review`, and `deploy` tickets can live in the same queue
- the single-active model keeps those tasks serialized
- separate or heavier lanes can live in their own folders with their own Aftercare runtime

## Install As A Skill

Aftercare ships with a handwritten first-party installer.
It installs a small skill bundle: the generic `aftercare` router plus explicit command skills such as `ac-add`, `ac-list`, `ac-force-next`, and `ac-sync`.
It currently targets the mainstream hosts only:

- Claude Code
- Codex
- Cursor
- Gemini
- Antigravity

Recommended install order:

1. Use the platform-native skill install path first
2. Use the repo installer to copy the bundled skill into that native path
3. Keep third-party installer platforms as optional, not primary

Preferred install command:

```bash
npm run aftercare:install-skill
```

That command now opens a small interactive installer and asks:

- which host to install for
- whether this is a global or project install
- which project path to use when you choose project scope

Useful explicit variants:

```bash
npm run aftercare:install-skill -- --host codex --scope global
npm run aftercare:install-skill -- --host claude --scope project --target /path/to/project
npm run aftercare:install-skill -- --host all --scope project --target /path/to/project
```

Preferred uninstall command:

```bash
npm run aftercare:uninstall-skill
```

Useful explicit uninstall variants:

```bash
npm run aftercare:uninstall-skill -- --host codex --scope global
npm run aftercare:uninstall-skill -- --host claude --scope project --target /path/to/project
```

The uninstaller removes only the Aftercare bundle directories and leaves unrelated skills untouched.

Native install roots used by the installer:

- Claude Code global: `~/.claude/skills/`
- Codex global: `$CODEX_HOME/skills/` or `~/.codex/skills/`
- Cursor global: `~/.cursor/skills/`
- Gemini global: `~/.gemini/skills/`
- Antigravity global: `~/.gemini/antigravity/skills/`
- Claude Code project: `<project>/.claude/skills/`
- Codex project: `<project>/.agents/skills/`
- Cursor project: `<project>/.cursor/skills/`
- Gemini project: `<project>/.gemini/skills/`
- Antigravity project: `<project>/.gemini/antigravity/skills/`

The installer writes the bundled skill directories into those roots, including `aftercare`, `ac-help`, `ac-init`, `ac-add`, `ac-list`, `ac-show`, `ac-pick-next`, `ac-start`, `ac-force-next`, `ac-reopen`, `ac-block`, `ac-done`, `ac-defer`, `ac-cancel`, `ac-run-next`, `ac-run-loop`, `ac-summary`, and `ac-sync`.

`--host auto` detects installed hosts and falls back to Codex when nothing is detected.

After installation, you can interact with the model directly:

- "Use $aftercare to initialize this repo"
- "Use $aftercare to add a P1 ticket for mobile CTA wrapping"
- "Use $ac-add to add a P1 test ticket for checkout smoke verification"
- "Use $ac-force-next AC-0007"
- "Use $ac-list to show the current queue"
- "Use $ac-pick-next to recommend the next ticket"
- "Use $ac-done AC-0003 because it is verified"
- "Use $ac-sync to regenerate the summary"
- "Use $ac-help to show the command surface"
- "Use $ac-start AC-0007"
- "Use $ac-force-next AC-0008"
- "Use $ac-reopen AC-0003 because acceptance failed"

On slash-capable hosts, these explicit skills may also appear as `/ac-add`, `/ac-list`, `/ac-force-next`, and similar names.

If the skill is installed globally, the flow does not change:

- the runtime script lives in the global skill directory
- the target repo is still the repo you are working in
- `.aftercare/` still lives inside the target repo
- the first operation in a fresh repo is still `init-repo`

## Core Queue Rules

- the queue is non-preemptive
- `pick-next` recommends, but does not claim
- `force-next <id>` or `add-ticket --force-next true` reorders the queued lane without interrupting active work
- `reopen <id>` returns a finished, blocked, deferred, or cancelled ticket to `queued` when the same issue needs another pass
- `start <id>` is the claim boundary
- `blocked / deferred / cancelled` do not participate in automatic selection
- new tickets can arrive while one ticket is in progress
- one shared queue can mix `fix`, `test`, `review`, and `deploy`
- reordering only matters when the active ticket leaves `in_progress`

## Queue Workspaces

Aftercare should be thought of as a reusable queue engine.

- one project can keep a single `.aftercare/` for small fixes and light tests
- a larger test effort can live in its own separate workspace
- a release or deploy lane can also live in its own separate workspace if you want hard isolation

The model is shared, but each queue workspace keeps its own state, history,
and execution context.

## Simplest Workflow

Most of the time, the user-facing path should be this simple:

```bash
npm run aftercare:init-repo
node ./bin/aftercare-tools.cjs add-ticket --title "Fix mobile CTA wrapping" --type fix --priority P1 --area ui --project aftercare
node ./bin/aftercare-tools.cjs add-ticket --title "Run checkout smoke test" --type test --priority P1 --area qa --project aftercare
node ./bin/aftercare-tools.cjs add-ticket --title "Review release diff" --type review --priority P2 --area code --project aftercare
node ./bin/aftercare-tools.cjs run-loop . --simulate done --max-runs 10
node ./bin/aftercare-tools.cjs sync-project .
```

That is the default loop:

`add anytime -> run-loop -> reopen if acceptance fails -> run-loop again -> sync-project`

You only need `list`, `pick-next`, and `start` when you want manual operator control.

If acceptance fails after a ticket was marked done, prefer reopening the same ticket:

```bash
node ./bin/aftercare-tools.cjs reopen AC-0003 . --reason "Acceptance failed on mobile layout" --force-next true
```

Use the same ticket when it is the same problem and you are doing another repair pass.
Create a new ticket only when acceptance uncovered a different issue that should be tracked separately.

## Transitional Helper Mode

You can also use:

```bash
node ./bin/aftercare-tools.cjs run-next . --simulate done
node ./bin/aftercare-tools.cjs run-loop . --simulate done --max-runs 10
```

This path already creates:

- a context package
- a run result
- queue updates
- summary recovery artifacts

But it is still a transitional helper path.
The adapter execution layer is not the finished center of the product yet.

## Commands

- `init-repo`
- `add-ticket`
- `list`
- `show <id>`
- `pick-next`
- `start <id>`
- `force-next <id>`
- `reopen <id>`
- `block <id>`
- `done <id>`
- `defer <id>`
- `cancel <id>`
- `run-next`
- `run-loop`
- `summary`
- `sync-project`

## Explicit Command Skills

The generic router is still `aftercare`, but the bundle now also ships direct command skills:

- `ac-help`
- `ac-init`
- `ac-add`
- `ac-list`
- `ac-show`
- `ac-pick-next`
- `ac-start`
- `ac-force-next`
- `ac-reopen`
- `ac-block`
- `ac-done`
- `ac-defer`
- `ac-cancel`
- `ac-run-next`
- `ac-run-loop`
- `ac-summary`
- `ac-sync`

These are useful when you want an explicit command-style entry point similar to a slash command instead of routing everything through the generic skill.

## What It Fits Well

Aftercare is not tied to a single build skill.
It fits any build workflow that leaves behind durable artifacts, especially:

- roadmap-driven workflows
- spec-driven workflows
- pipeline-driven workflows
- hybrid workflows

That also makes it a strong fit for build skills such as:

- GSD and similar roadmap / phase oriented build skills
- Superpowers and similar spec / execution oriented build skills
- other artifact-heavy build workflows

The point is not the tool name.
The point is whether the workflow leaves enough truth behind for Aftercare to
scan, normalize, track, and summarize.

## Current Boundary

Today, Aftercare already gives you a reliable base for:

- ticket intake
- queue lifecycle control
- current-state projection
- append-only event history
- summary recovery
- shared small-fix and small-test queueing inside one workspace

The next layer is still ahead:

- richer scan and overview generation
- stronger context package and run-result contracts
- generic downstream adapters
- deeper mainline sync

## Smoke Demo

A Codex-focused end-to-end smoke demo lives in [smoke/codex-treasure-dash](./smoke/codex-treasure-dash/README.md).
It includes:

- a small playable browser game
- a project-local Aftercare skill bundle under `./.agents/skills/`
- generated `.aftercare/` state and event history
- a completed `add -> start -> done -> sync-project` example

## Reading Order

If you are new to the repo, read in this order:

1. [README.md](./README.md)
2. [README.zh-CN.md](./README.zh-CN.md)
3. [PRD](./.planning/PRD.md)
4. [Project State](./.planning/STATE.md)
5. [Information Architecture](./references/information-architecture.md)
6. [File Protocol](./references/file-protocol.md)
7. [Command Reference](./commands/aftercare/command-reference.md)
8. [Bundled Skill](./skills/aftercare/SKILL.md)
9. [Codex Smoke Demo](./smoke/codex-treasure-dash/README.md)
