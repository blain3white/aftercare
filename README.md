English | [简体中文](./README.zh-CN.md)

# Aftercare

Aftercare is a general-purpose post-build queue engine.

It gives fixes, small tests, review follow-ups, and deploy tasks a dedicated lane after the main build work is already done. Instead of keeping that work inside one bloated session, Aftercare stores the important truth in files and keeps the queue moving in a cleaner, smaller operating layer.

It is not a roadmap tool. It is not a replacement for your build workflow. It is the layer that helps you finish strong after the build.

## Why It Exists

Most projects do not become quiet after delivery. They usually keep producing:

- bugs found during QA or acceptance
- small polish tasks
- missing validation work
- review follow-ups
- release and deploy chores
- new tickets discovered while another ticket is already in progress

Without a dedicated after-build lane, teams usually fall back to one of these patterns:

- keep stuffing follow-up work into the main session until the main build story gets noisy
- open many isolated sessions and keep reloading context
- keep a manual todo list that is easy to drift away from actual execution

Aftercare gives that work a stable home. It works especially well anywhere a build leaves artifacts behind, whether the workflow is roadmap-driven, spec-driven, or pipeline-driven.

## Compared To Other Approaches

| Approach | Good At | Weak At |
| --- | --- | --- |
| Keep everything in the main session | Fastest to start | Main build history gets polluted and harder to trust |
| Open many isolated sessions | Better isolation | Context reload overhead, fragmented history, easy to lose the current queue |
| Keep a manual todo or issue list only | Familiar and simple | Weak execution flow, weak queue state, easy drift between docs and action |
| Aftercare | Clean post-build lane, persistent queue state, can accept new tickets anytime, good history | Requires a small runtime and a lightweight setup step |

The tradeoff is intentional: Aftercare adds a little structure so the project stays cleaner over time.

## Installation

Aftercare ships with a first-party installer and supports these mainstream agent hosts:

- Codex
- Claude Code
- Cursor
- Gemini
- Antigravity

### Quick Install

Recommended interactive install:

```bash
npx aftercare-installer@latest
```

Direct install examples:

```bash
npx aftercare-installer@latest --host codex --scope global
npx aftercare-installer@latest --host codex --scope project --target /path/to/project
npx aftercare-installer@latest --host claude --scope global
```

Uninstall:

```bash
npx aftercare-installer@latest uninstall --host codex --scope global
```

If you prefer the local repo scripts during development, they still work:

```bash
npm run aftercare:install-skill
npm run aftercare:uninstall-skill
```

### Verify The Install

For Codex, the installed bundle should appear under `$CODEX_HOME/skills` or `~/.codex/skills`.

After that, open a project repository and use one of these:

- `Use $aftercare to initialize this repo`
- `Use $ac-help to show the command surface`
- `Use $ac-add to add a queued ticket`

If you install globally, the workflow does not change:

- the runtime still writes `.aftercare/` inside the target repository
- the first step in a fresh repository is still `init-repo`

### Development Install From Source

If you are working on Aftercare itself, use the repo directly:

```bash
npm install
npm run aftercare:install-skill
```

### Optional: Install Via Another Agent

```text
Please install Aftercare for Codex on this machine.

Steps:
1. Run npx aftercare-installer@latest --host codex --scope global.
2. Verify that the Aftercare skill bundle exists under $CODEX_HOME/skills or ~/.codex/skills.
3. Tell me the installed path.
4. Then tell me the first command I should use inside a project repository.

Do not modify unrelated files.
```

## The Simplest Way To Use It

### Skill-First Flow

1. Install the skill.
2. In the project repository, say `Use $aftercare to initialize this repo`.
3. Add tickets anytime with commands like `Use $ac-add to add a P1 fix ticket for mobile CTA wrapping`.
4. Run the queue with `Use $ac-run-loop to process the queue`.
5. Write the summary back with `Use $ac-sync to write the summary back into the project`.
6. If acceptance fails on the same issue, say `Use $ac-reopen AC-0003 because acceptance failed on mobile layout`.

On slash-capable hosts, these explicit skills may appear as commands such as `/ac-add`, `/ac-list`, and `/ac-run-loop`.

### CLI Flow

```bash
npm run aftercare:init-repo
node ./bin/aftercare-tools.cjs add-ticket --root . --title "Fix mobile CTA wrapping" --type fix --priority P1 --area ui
node ./bin/aftercare-tools.cjs add-ticket --root . --title "Run checkout smoke test" --type test --priority P1 --area qa
node ./bin/aftercare-tools.cjs add-ticket --root . --title "Review release diff" --type review --priority P2 --area code
npm run aftercare:run-loop
npm run aftercare:sync-project
```

The default loop is simple:

`add anytime -> run-loop -> reopen if acceptance fails -> run-loop again -> sync-project`

## What Can Live In One Queue

One shared queue can mix these ticket types:

- `fix`
- `test`
- `review`
- `deploy`

That means you can keep lightweight fixes and lightweight tests in one lane. If a test or deploy lane becomes heavy, expensive, or sensitive, create a separate folder and give it its own Aftercare workspace.

## How It Stores Truth

Aftercare is file-driven. The main runtime artifacts are:

- `.aftercare/OVERVIEW.md` for the stable map of the project
- `.aftercare/STATE.md` for the current operating view
- `.aftercare/tickets.jsonl` for queue truth
- `.aftercare/history/events/events.jsonl` for append-only lifecycle history
- `.aftercare/queue-view.json` for a derived queue view

This is what keeps the system usable across sessions without depending on one long chat transcript.

## Core Rules

- the queue is non-preemptive
- only one ticket can be `in_progress` at a time
- new tickets can be added while another ticket is active
- selection order is `force-next -> P0 -> P1 -> P2 -> FIFO`
- `pick-next` recommends, but does not claim
- `start <id>` is the explicit claim boundary
- `force-next <id>` promotes one queued ticket to be next without interrupting active work
- `reopen <id>` is the right move when the same issue needs another repair pass
- `blocked`, `deferred`, and `cancelled` do not participate in automatic selection

## Common Commands

| Command | What It Does |
| --- | --- |
| `init-repo` | Initialize `.aftercare/` in the current repository |
| `add-ticket` | Add a new queued ticket |
| `list` | Show the current queue view |
| `pick-next` | Recommend the next ticket without claiming it |
| `start <id>` | Explicitly claim a ticket |
| `force-next <id>` | Make one queued ticket become the next ticket |
| `reopen <id>` | Send a finished ticket back to `queued` for another pass |
| `run-loop` | Process tickets until the queue is empty or blocked |
| `sync-project` | Write the latest Aftercare summary back into project memory |

You can inspect the full runtime surface with `npm run aftercare:help`.

## Who It Fits Best

Aftercare is a strong fit when you already have a build workflow and want a cleaner way to handle everything that happens after delivery. It is especially useful when your projects keep generating lots of small follow-up tasks and you do not want your main build context to turn into an endless repair thread.
