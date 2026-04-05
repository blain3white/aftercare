# Install Aftercare

Aftercare ships with a handwritten first-party installer.
The goal is simple: copy the bundled skill bundle into the host's native skill
directory without depending on a third-party installer service.

Supported hosts:

- Claude Code
- Codex
- Cursor
- Gemini
- Antigravity

Recommended strategy:

1. Use the repo installer as the primary install path
2. Install into the host-native skill directory
3. Keep runtime queue state inside the target repo's `.aftercare/`

## Install Commands

Preferred command:

```bash
npm run aftercare:install-skill
```

That command opens a lightweight interactive installer.
It asks for:

- host
- install scope
- target project path when needed

Useful explicit variants:

```bash
npm run aftercare:install-skill -- --host codex --scope global
npm run aftercare:install-skill -- --host claude --scope project --target /path/to/project
npm run aftercare:install-skill -- --host all --scope project --target /path/to/project
```

## Uninstall Commands

Preferred command:

```bash
npm run aftercare:uninstall-skill
```

Useful explicit variants:

```bash
npm run aftercare:uninstall-skill -- --host codex --scope global
npm run aftercare:uninstall-skill -- --host claude --scope project --target /path/to/project
```

The uninstaller removes only the Aftercare bundle directories and leaves unrelated skills untouched.

The handwritten installer also supports direct Node usage:

```bash
node ./bin/install-aftercare-skill.mjs --host cursor --scope global
```

## Install Paths

Global install roots:

- Claude Code: `~/.claude/skills/`
- Codex: `$CODEX_HOME/skills/` or `~/.codex/skills/`
- Cursor: `~/.cursor/skills/`
- Gemini: `~/.gemini/skills/`
- Antigravity: `~/.gemini/antigravity/skills/`

Project-local install roots:

- Claude Code: `<project>/.claude/skills/`
- Codex: `<project>/.agents/skills/`
- Cursor: `<project>/.cursor/skills/`
- Gemini: `<project>/.gemini/skills/`
- Antigravity: `<project>/.gemini/antigravity/skills/`

The installer writes the bundled directories into those roots, including `aftercare`, `ac-help`, `ac-init`, `ac-add`, `ac-list`, `ac-show`, `ac-pick-next`, `ac-start`, `ac-force-next`, `ac-reopen`, `ac-block`, `ac-done`, `ac-defer`, `ac-cancel`, `ac-run-next`, `ac-run-loop`, `ac-summary`, and `ac-sync`.

`--host auto` detects installed hosts from the local machine and falls back to
Codex when nothing is detected.

`--host all` writes the skill into every supported host path for the chosen
scope.

## What Does Not Change After Install

If the skill is installed globally:

- the runtime script lives in the host's global skill directory
- the target repo is still the repo you are currently operating in
- `.aftercare/` still lives inside the target repo
- the first operation in a fresh repo is still `init-repo`

If the skill is installed project-locally:

- prefer the project-local runtime script first
- keep all queue state inside that same project
- behavior stays identical to the global install

## Direct Model Interaction Examples

- "Use $aftercare to initialize this repo"
- "Use $ac-add to add a P1 review ticket for checkout changes"
- "Use $ac-force-next AC-0007"
- "Use $ac-list to show the current queue"
- "Use $ac-sync to regenerate the summary"
- "Use $ac-help to show the command surface"
- "Use $ac-start AC-0007"
- "Use $ac-reopen AC-0003 because acceptance failed"

On slash-capable hosts, these explicit skills may also appear as `/ac-add`, `/ac-list`, `/ac-force-next`, and similar names.
