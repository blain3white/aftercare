#!/usr/bin/env node

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline/promises";
import { pathToFileURL } from "node:url";

const HOSTS = {
  claude: {
    label: "Claude Code",
    globalDir: (home) => path.join(home, ".claude", "skills"),
    projectDir: (target) => path.join(target, ".claude", "skills"),
    detectedBy: (home) => [path.join(home, ".claude")],
    commands: ["claude"]
  },
  codex: {
    label: "Codex",
    globalDir: (_home, env) => path.join(codexHome(env), "skills"),
    projectDir: (target) => path.join(target, ".agents", "skills"),
    detectedBy: (home, env) => [codexHome(env), path.join(home, ".codex"), path.join(home, ".agents")],
    commands: ["codex"]
  },
  cursor: {
    label: "Cursor",
    globalDir: (home) => path.join(home, ".cursor", "skills"),
    projectDir: (target) => path.join(target, ".cursor", "skills"),
    detectedBy: (home) => [path.join(home, ".cursor")],
    commands: ["cursor"]
  },
  gemini: {
    label: "Gemini",
    globalDir: (home) => path.join(home, ".gemini", "skills"),
    projectDir: (target) => path.join(target, ".gemini", "skills"),
    detectedBy: (home) => [path.join(home, ".gemini")],
    commands: ["gemini"]
  },
  antigravity: {
    label: "Antigravity",
    globalDir: (home) => path.join(home, ".gemini", "antigravity", "skills"),
    projectDir: (target) => path.join(target, ".gemini", "antigravity", "skills"),
    detectedBy: (home) => [path.join(home, ".gemini", "antigravity"), path.join(home, ".antigravity")],
    commands: ["antigravity"]
  }
};

const HOST_ORDER = ["claude", "codex", "cursor", "gemini", "antigravity"];
const HOST_ALIASES = {
  claude: "claude",
  "claude-code": "claude",
  claudecode: "claude",
  codex: "codex",
  cursor: "cursor",
  gemini: "gemini",
  antigravity: "antigravity",
  "anti-gravity": "antigravity"
};
const BUNDLED_SKILLS = [
  "aftercare",
  "ac-add",
  "ac-block",
  "ac-cancel",
  "ac-defer",
  "ac-done",
  "ac-force-next",
  "ac-help",
  "ac-init",
  "ac-list",
  "ac-pick-next",
  "ac-reopen",
  "ac-run-loop",
  "ac-run-next",
  "ac-show",
  "ac-start",
  "ac-summary",
  "ac-sync"
];

function usage() {
  console.error(
    [
      "Uninstall the bundled Aftercare skill bundle",
      "",
      "Usage:",
      "  npx aftercare-installer@latest uninstall",
      "  npx aftercare-installer@latest uninstall --host auto --scope global",
      "  npx aftercare-installer@latest uninstall --host codex --scope global",
      "  npx aftercare-installer@latest uninstall --host claude --scope project --target /path/to/project",
      "  node ./bin/uninstall-aftercare-skill.mjs --host all --scope project --target /path/to/project",
      "",
      "Options:",
      "  --host <name>           claude|codex|cursor|gemini|antigravity|auto|all",
      "  --scope <name>          global|project",
      "  --mode <name>           Legacy alias for --scope",
      "  --target <path>         Target project root for project uninstalls (defaults to cwd)",
      "  --dest <path>           Override the host skill root directory directly",
      "  --yes                   Accept interactive defaults when prompting",
      "  -h, --help              Show help"
    ].join("\n")
  );
}

function parseArgs(argv) {
  const result = { _: [] };

  for (let i = 0; i < argv.length; i += 1) {
    const part = argv[i];

    if (part === "-h") {
      result.help = true;
      continue;
    }

    if (part.startsWith("--")) {
      const eqIndex = part.indexOf("=");
      const key = part.slice(2, eqIndex === -1 ? undefined : eqIndex);

      if (eqIndex !== -1) {
        result[key] = part.slice(eqIndex + 1);
        continue;
      }

      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        result[key] = true;
      } else {
        result[key] = next;
        i += 1;
      }
      continue;
    }

    result._.push(part);
  }

  return result;
}

function codexHome(env = process.env) {
  return env.CODEX_HOME || path.join(os.homedir(), ".codex");
}

function normalizeScope(value) {
  const scope = (value || "").toLowerCase();
  if (scope === "global" || scope === "project") {
    return scope;
  }
  throw new Error("Unsupported scope. Use --scope global or --scope project.");
}

function normalizeHost(value) {
  const host = (value || "auto").toLowerCase();
  if (host === "auto" || host === "all") {
    return host;
  }
  if (HOST_ALIASES[host]) {
    return HOST_ALIASES[host];
  }
  throw new Error("Unsupported host. Use claude, codex, cursor, gemini, antigravity, auto, or all.");
}

function commandExists(command, env = process.env) {
  const pathValue = env.PATH || "";
  const parts = pathValue.split(path.delimiter).filter(Boolean);

  for (const baseDir of parts) {
    const candidate = path.join(baseDir, command);
    if (fs.existsSync(candidate)) {
      return true;
    }
  }

  return false;
}

function detectHosts(home, env) {
  return HOST_ORDER.filter((hostName) => {
    const host = HOSTS[hostName];
    const seenPath = host.detectedBy(home, env).some((candidate) => fs.existsSync(candidate));
    const seenCommand = host.commands.some((command) => commandExists(command, env));
    return seenPath || seenCommand;
  });
}

function resolveHosts(requestedHost, home, env) {
  if (requestedHost === "all") {
    return [...HOST_ORDER];
  }

  if (requestedHost !== "auto") {
    return [requestedHost];
  }

  const detected = detectHosts(home, env);
  return detected.length ? detected : ["codex"];
}

function createPromptSession(args) {
  const interactive = process.stdin.isTTY && process.stderr.isTTY && !args.yes;

  if (!interactive) {
    return {
      async ask(_question, defaultValue) {
        return defaultValue;
      },
      async askYesNo(_question, defaultValue) {
        return defaultValue;
      },
      close() {}
    };
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stderr
  });

  return {
    async ask(question, defaultValue) {
      const suffix = defaultValue ? " [default: " + defaultValue + "]" : "";
      const answer = await rl.question(question + suffix + ": ");
      return answer.trim() || defaultValue;
    },
    async askYesNo(question, defaultValue) {
      const defaultLabel = defaultValue ? "Y/n" : "y/N";
      const answer = await rl.question(question + " (" + defaultLabel + "): ");
      const normalized = answer.trim().toLowerCase();

      if (!normalized) {
        return defaultValue;
      }
      if (normalized === "y" || normalized === "yes") {
        return true;
      }
      if (normalized === "n" || normalized === "no") {
        return false;
      }
      throw new Error("Please answer yes or no.");
    },
    close() {
      rl.close();
    }
  };
}

function hasExplicitShape(args) {
  return Boolean(args.scope || args.mode || args.host || args.dest);
}

async function collectInteractiveArgs(args, promptSession, env = process.env) {
  const nextArgs = { ...args };
  const detectedHosts = detectHosts(os.homedir(), env);
  const suggestedHost = detectedHosts.length ? "auto" : "codex";

  if (!nextArgs.host) {
    process.stderr.write(
      [
        "Aftercare uninstaller",
        "Detected hosts: " + (detectedHosts.length ? detectedHosts.join(", ") : "(none, will fall back to codex)"),
        ""
      ].join("\n")
    );
    nextArgs.host = await promptSession.ask(
      "Choose host (auto, claude, codex, cursor, gemini, antigravity, all)",
      suggestedHost
    );
  }

  if (!nextArgs.scope && !nextArgs.mode) {
    nextArgs.scope = await promptSession.ask("Choose uninstall scope (global or project)", "global");
  }

  const scope = nextArgs.scope || nextArgs.mode;
  if ((scope === "project" || scope === "PROJECT") && !nextArgs.target && !nextArgs.dest) {
    nextArgs.target = await promptSession.ask("Project target path", process.cwd());
  }

  return nextArgs;
}

function resolveUninstallTargets(args, env = process.env) {
  const home = os.homedir();
  const requestedHost = normalizeHost(args.host || "auto");
  const scope = normalizeScope(args.scope || args.mode || "global");

  if (args.dest) {
    if (requestedHost === "auto" || requestedHost === "all") {
      throw new Error("--dest can only be used with a single explicit host.");
    }

    const destinationRoot = path.resolve(args.dest);
    return {
      requested_host: requestedHost,
      resolved_hosts: [requestedHost],
      scope,
      target_root: null,
      bundled_skills: BUNDLED_SKILLS,
      uninstalls: BUNDLED_SKILLS.map((skill) => ({
        host: requestedHost,
        label: HOSTS[requestedHost].label,
        skill,
        destination: path.join(destinationRoot, skill)
      }))
    };
  }

  const hosts = resolveHosts(requestedHost, home, env);
  let targetRoot = null;

  if (scope === "project") {
    targetRoot = path.resolve(args.target || process.cwd());
    if (!fs.existsSync(targetRoot) || !fs.statSync(targetRoot).isDirectory()) {
      throw new Error("Project target does not exist or is not a directory: " + targetRoot);
    }
  }

  const uninstalls = [];
  for (const hostName of hosts) {
    const host = HOSTS[hostName];
    const destinationRoot = scope === "global" ? host.globalDir(home, env) : host.projectDir(targetRoot, env);

    for (const skill of BUNDLED_SKILLS) {
      uninstalls.push({
        host: hostName,
        label: host.label,
        skill,
        destination: path.join(destinationRoot, skill)
      });
    }
  }

  return {
    requested_host: requestedHost,
    resolved_hosts: hosts,
    scope,
    target_root: targetRoot,
    bundled_skills: BUNDLED_SKILLS,
    uninstalls
  };
}

async function confirmRemoval(plan, promptSession) {
  const existing = plan.uninstalls.filter((target) => fs.existsSync(target.destination));
  if (!existing.length) {
    return true;
  }

  process.stderr.write(existing.map((target) => "Will remove: " + target.destination).join("\n") + "\n");
  return promptSession.askYesNo("Remove these Aftercare skill directories?", true);
}

function removeTargets(targets) {
  const removed = [];
  const skipped = [];

  for (const target of targets) {
    if (!fs.existsSync(target.destination)) {
      skipped.push({ ...target, reason: "not_found" });
      continue;
    }

    fs.rmSync(target.destination, { recursive: true, force: true });
    removed.push(target);
  }

  return { removed, skipped };
}

function nextSteps(scope, removed) {
  const hosts = [...new Set(removed.map((entry) => entry.label))];
  if (!hosts.length) {
    return [
      "No installed Aftercare skill directories were removed.",
      "Run npm run aftercare:install-skill if you need to install the bundle again."
    ];
  }

  const hostText = hosts.join(", ");
  if (scope === "global") {
    return [
      "Restart " + hostText + " to refresh skill discovery.",
      "Run npm run aftercare:install-skill if you want the bundle back later."
    ];
  }

  return [
    "Reopen the target project in " + hostText + " if the host caches skill discovery.",
    "Run npm run aftercare:install-skill -- --scope project if you want the bundle back later."
  ];
}

export async function runCli(argv = process.argv.slice(2)) {
  let args = parseArgs(argv);
  const promptSession = createPromptSession(args);

  try {
    if (args.help || args.h) {
      usage();
      process.exit(0);
    }

    if (!hasExplicitShape(args)) {
      args = await collectInteractiveArgs(args, promptSession);
    }

    const plan = resolveUninstallTargets(args);
    const confirmed = await confirmRemoval(plan, promptSession);
    const result = confirmed
      ? removeTargets(plan.uninstalls)
      : {
          removed: [],
          skipped: plan.uninstalls.map((entry) => ({ ...entry, reason: "cancelled" }))
        };

    process.stdout.write(
      JSON.stringify(
        {
          scope: plan.scope,
          requested_host: plan.requested_host,
          resolved_hosts: plan.resolved_hosts,
          target_root: plan.target_root,
          bundled_skills: plan.bundled_skills,
          removed: result.removed.map((entry) => ({
            host: entry.host,
            label: entry.label,
            skill: entry.skill,
            destination: entry.destination
          })),
          skipped: result.skipped.map((entry) => ({
            host: entry.host,
            label: entry.label,
            skill: entry.skill,
            destination: entry.destination,
            reason: entry.reason
          })),
          next_steps: nextSteps(plan.scope, result.removed)
        },
        null,
        2
      ) + "\n"
    );
  } finally {
    promptSession.close();
  }
}

const isDirectExecution = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectExecution) {
  (async () => {
    try {
      await runCli();
    } catch (error) {
      console.error(error.message);
      process.exit(1);
    }
  })();
}
