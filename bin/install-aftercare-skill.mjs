#!/usr/bin/env node

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline/promises";
import { fileURLToPath, pathToFileURL } from "node:url";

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

function usage() {
  console.error(
    [
      "Install the bundled Aftercare skill bundle",
      "",
      "Usage:",
      "  npx aftercare-installer@latest",
      "  npx aftercare-installer@latest --host auto --scope global",
      "  npx aftercare-installer@latest --host codex --scope global",
      "  npx aftercare-installer@latest --host claude --scope project --target /path/to/project",
      "  node ./bin/install-aftercare-skill.mjs --host all --scope project --target /path/to/project",
      "",
      "Options:",
      "  --host <name>           claude|codex|cursor|gemini|antigravity|auto|all",
      "  --scope <name>          global|project",
      "  --mode <name>           Legacy alias for --scope",
      "  --target <path>         Target project root for project installs (defaults to cwd)",
      "  --dest <path>           Override the host skill root directory directly",
      "  --force                 Replace existing destination(s)",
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

function repoRoot() {
  const filePath = fileURLToPath(import.meta.url);
  return path.resolve(path.dirname(filePath), "..");
}

function skillsRoot() {
  return path.join(repoRoot(), "skills");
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

function discoverBundledSkills(root = skillsRoot()) {
  if (!fs.existsSync(root)) {
    throw new Error("Bundled skills root not found: " + root);
  }

  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => ({
      name: entry.name,
      source: path.join(root, entry.name)
    }))
    .filter((entry) => fs.existsSync(path.join(entry.source, "SKILL.md")))
    .sort((a, b) => {
      if (a.name === "aftercare") {
        return -1;
      }
      if (b.name === "aftercare") {
        return 1;
      }
      return a.name.localeCompare(b.name);
    });
}

function resolveInstallTargets(args, env = process.env) {
  const home = os.homedir();
  const requestedHost = normalizeHost(args.host || "auto");
  const scope = normalizeScope(args.scope || args.mode || "global");
  const bundledSkills = discoverBundledSkills();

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
      bundled_skills: bundledSkills.map((skill) => skill.name),
      installs: bundledSkills.map((skill) => ({
        host: requestedHost,
        label: HOSTS[requestedHost].label,
        skill: skill.name,
        source: skill.source,
        destination: path.join(destinationRoot, skill.name)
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

  const installs = [];
  for (const hostName of hosts) {
    const host = HOSTS[hostName];
    const destinationRoot = scope === "global" ? host.globalDir(home, env) : host.projectDir(targetRoot, env);

    for (const skill of bundledSkills) {
      installs.push({
        host: hostName,
        label: host.label,
        skill: skill.name,
        source: skill.source,
        destination: path.join(destinationRoot, skill.name)
      });
    }
  }

  return {
    requested_host: requestedHost,
    resolved_hosts: hosts,
    scope,
    target_root: targetRoot,
    bundled_skills: bundledSkills.map((skill) => skill.name),
    installs
  };
}

function hasExplicitInstallShape(args) {
  return Boolean(args.scope || args.mode || args.host || args.dest);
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

async function collectInteractiveArgs(args, promptSession, env = process.env) {
  const nextArgs = { ...args };
  const detectedHosts = detectHosts(os.homedir(), env);
  const suggestedHost = detectedHosts.length ? "auto" : "codex";

  if (!nextArgs.host) {
    process.stderr.write(
      [
        "Aftercare installer",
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
    nextArgs.scope = await promptSession.ask("Choose install scope (global or project)", "global");
  }

  const scope = nextArgs.scope || nextArgs.mode;
  if ((scope === "project" || scope === "PROJECT") && !nextArgs.target && !nextArgs.dest) {
    nextArgs.target = await promptSession.ask("Project target path", process.cwd());
  }

  return nextArgs;
}

function copyDir(source, destination) {
  fs.mkdirSync(destination, { recursive: true });

  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);

    if (entry.isDirectory()) {
      copyDir(from, to);
      continue;
    }

    fs.copyFileSync(from, to);
    fs.chmodSync(to, fs.statSync(from).mode);
  }
}

function installTargets(targets, force) {
  for (const target of targets) {
    if (fs.existsSync(target.destination) && !force) {
      throw new Error("Destination already exists: " + target.destination + ". Use --force to replace it.");
    }
  }

  for (const target of targets) {
    if (fs.existsSync(target.destination)) {
      fs.rmSync(target.destination, { recursive: true, force: true });
    }

    fs.mkdirSync(path.dirname(target.destination), { recursive: true });
    copyDir(target.source, target.destination);
  }
}

function nextSteps(scope, installs) {
  const hosts = [...new Set(installs.map((entry) => entry.label))];
  const hostText = hosts.join(", ");

  if (scope === "global") {
    return [
      "Restart " + hostText + " to refresh skill discovery.",
      "Open a target repo and ask the model to use $aftercare or an explicit skill such as $ac-add.",
      "On slash-capable hosts, the explicit command skills may also appear as /ac-add, /ac-list, and similar names."
    ];
  }

  return [
    "Open the target project in " + hostText + ".",
    "Ask the model to use $aftercare or an explicit skill such as $ac-add inside that project.",
    "On slash-capable hosts, the explicit command skills may also appear as /ac-add, /ac-list, and similar names."
  ];
}

async function resolveForce(args, plan, promptSession) {
  if (args.force) {
    return true;
  }

  const existing = plan.installs.filter((target) => fs.existsSync(target.destination));
  if (!existing.length) {
    return false;
  }

  process.stderr.write(
    existing.map((target) => "Existing install: " + target.destination).join("\n") + "\n"
  );

  const replace = await promptSession.askYesNo("Replace existing install directories?", false);
  if (!replace) {
    throw new Error("Installation cancelled because destination already exists.");
  }

  return true;
}

export async function runCli(argv = process.argv.slice(2)) {
  let args = parseArgs(argv);
  const promptSession = createPromptSession(args);

  try {
    if (args.help || args.h) {
      usage();
      process.exit(0);
    }

    if (!hasExplicitInstallShape(args)) {
      args = await collectInteractiveArgs(args, promptSession);
    }

    const plan = resolveInstallTargets(args);
    const force = await resolveForce(args, plan, promptSession);
    installTargets(plan.installs, force);

    process.stdout.write(
      JSON.stringify(
        {
          scope: plan.scope,
          requested_host: plan.requested_host,
          resolved_hosts: plan.resolved_hosts,
          target_root: plan.target_root,
          bundled_skills: plan.bundled_skills,
          installs: plan.installs.map((entry) => ({
            host: entry.host,
            label: entry.label,
            skill: entry.skill,
            destination: entry.destination
          })),
          next_steps: nextSteps(plan.scope, plan.installs)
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
