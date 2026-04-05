import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const repoRoot = path.resolve(import.meta.dirname, "..");
const installerPath = path.join(repoRoot, "bin", "install-aftercare-skill.mjs");
const bundledSkills = fs
  .readdirSync(path.join(repoRoot, "skills"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .filter((name) => fs.existsSync(path.join(repoRoot, "skills", name, "SKILL.md")))
  .sort((a, b) => {
    if (a === "aftercare") {
      return -1;
    }
    if (b === "aftercare") {
      return 1;
    }
    return a.localeCompare(b);
  });

function makeTempRoot() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "aftercare-installer-"));
}

function runInstaller(args, options = {}) {
  const home = options.home || makeTempRoot();
  const env = {
    ...process.env,
    HOME: home,
    USERPROFILE: home,
    CODEX_HOME: options.codexHome || path.join(home, ".codex"),
    ...options.env
  };

  const result = spawnSync(process.execPath, [installerPath, ...args], {
    encoding: "utf8",
    env,
    input: options.input
  });

  return { ...result, home, env };
}

function runInstallerJson(args, options = {}) {
  const result = runInstaller(args, options);
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout ||       'Installer failed: ' + args.join(' '));
  }
  return { ...result, json: JSON.parse(result.stdout) };
}

function assertSkillBundleInstalled(destinationRoot) {
  for (const skill of bundledSkills) {
    assert.equal(fs.existsSync(path.join(destinationRoot, skill, 'SKILL.md')), true);
    assert.equal(fs.existsSync(path.join(destinationRoot, skill, 'agents', 'openai.yaml')), true);
  }

  assert.equal(
    fs.existsSync(path.join(destinationRoot, 'aftercare', 'scripts', 'aftercare-tools.cjs')),
    true
  );
  assert.equal(
    fs.existsSync(path.join(destinationRoot, 'aftercare', 'references', 'install.md')),
    true
  );
}

function destinationFor(result, skill, host) {
  return result.json.installs.find((entry) => entry.skill === skill && entry.host === host)?.destination || null;
}

test("global codex install targets CODEX_HOME skills directory", () => {
  const home = makeTempRoot();
  const codexHome = path.join(home, "custom-codex-home");
  const result = runInstallerJson(["--host", "codex", "--scope", "global"], { home, codexHome });
  const destinationRoot = path.join(codexHome, "skills");

  assert.deepEqual(result.json.resolved_hosts, ["codex"]);
  assert.equal(result.json.scope, "global");
  assert.deepEqual(result.json.bundled_skills, bundledSkills);
  assert.equal(result.json.installs.filter((entry) => entry.host === 'codex').length, bundledSkills.length);
  assert.equal(destinationFor(result, 'aftercare', 'codex'), path.join(destinationRoot, 'aftercare'));
  assert.equal(destinationFor(result, 'ac-add', 'codex'), path.join(destinationRoot, 'ac-add'));
  assertSkillBundleInstalled(destinationRoot);
});

test("project Claude install lands in .claude/skills inside target repo", () => {
  const target = makeTempRoot();
  const result = runInstallerJson(
    ["--host", "claude", "--scope", "project", "--target", target],
    { home: makeTempRoot() }
  );
  const destinationRoot = path.join(target, ".claude", "skills");

  assert.equal(result.json.target_root, target);
  assert.deepEqual(result.json.resolved_hosts, ["claude"]);
  assert.equal(destinationFor(result, 'aftercare', 'claude'), path.join(destinationRoot, 'aftercare'));
  assert.equal(destinationFor(result, 'ac-force-next', 'claude'), path.join(destinationRoot, 'ac-force-next'));
  assertSkillBundleInstalled(destinationRoot);
});

test("all global install writes every supported mainstream host path", () => {
  const home = makeTempRoot();
  const codexHome = path.join(home, ".codex");
  const result = runInstallerJson(["--host", "all", "--scope", "global"], { home, codexHome });
  const roots = {
    claude: path.join(home, ".claude", "skills"),
    codex: path.join(codexHome, "skills"),
    cursor: path.join(home, ".cursor", "skills"),
    gemini: path.join(home, ".gemini", "skills"),
    antigravity: path.join(home, ".gemini", "antigravity", "skills")
  };

  assert.deepEqual(result.json.resolved_hosts, [
    "claude",
    "codex",
    "cursor",
    "gemini",
    "antigravity"
  ]);
  assert.equal(result.json.installs.length, bundledSkills.length * 5);

  for (const [host, root] of Object.entries(roots)) {
    assert.equal(destinationFor(result, 'aftercare', host), path.join(root, 'aftercare'));
    assert.equal(destinationFor(result, 'ac-add', host), path.join(root, 'ac-add'));
    assertSkillBundleInstalled(root);
  }
});

test("auto host detection only installs detected host homes", () => {
  const home = makeTempRoot();
  fs.mkdirSync(path.join(home, ".cursor"), { recursive: true });

  const result = runInstallerJson(["--host", "auto", "--scope", "global"], {
    home,
    codexHome: path.join(home, ".absent-codex-home"),
    env: { PATH: "" }
  });
  const destinationRoot = path.join(home, ".cursor", "skills");

  assert.deepEqual(result.json.resolved_hosts, ["cursor"]);
  assert.equal(result.json.installs.length, bundledSkills.length);
  assert.equal(destinationFor(result, 'aftercare', 'cursor'), path.join(destinationRoot, 'aftercare'));
  assert.equal(destinationFor(result, 'ac-list', 'cursor'), path.join(destinationRoot, 'ac-list'));
  assertSkillBundleInstalled(destinationRoot);
});

test("legacy mode flag still works for codex-style project installs", () => {
  const target = makeTempRoot();
  const result = runInstallerJson(["--host", "codex", "--mode", "project", "--target", target], {
    home: makeTempRoot()
  });
  const destinationRoot = path.join(target, ".agents", "skills");

  assert.equal(result.json.scope, "project");
  assert.equal(destinationFor(result, 'aftercare', 'codex'), path.join(destinationRoot, 'aftercare'));
  assert.equal(destinationFor(result, 'ac-summary', 'codex'), path.join(destinationRoot, 'ac-summary'));
  assertSkillBundleInstalled(destinationRoot);
});

test("no-arg install defaults to detected-auto global flow in non-tty mode", () => {
  const home = makeTempRoot();
  fs.mkdirSync(path.join(home, ".cursor"), { recursive: true });

  const result = runInstallerJson([], {
    home,
    codexHome: path.join(home, ".absent-codex-home"),
    env: { PATH: "" },
    input: "\n\n"
  });
  const destinationRoot = path.join(home, ".cursor", "skills");

  assert.equal(result.stderr.includes("Aftercare installer"), true);
  assert.deepEqual(result.json.resolved_hosts, ["cursor"]);
  assert.equal(result.json.scope, "global");
  assert.equal(destinationFor(result, 'aftercare', 'cursor'), path.join(destinationRoot, 'aftercare'));
  assert.equal(destinationFor(result, 'ac-add', 'cursor'), path.join(destinationRoot, 'ac-add'));
  assertSkillBundleInstalled(destinationRoot);
});
