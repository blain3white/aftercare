import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const repoRoot = path.resolve(import.meta.dirname, "..");
const installerPath = path.join(repoRoot, "bin", "install-aftercare-skill.mjs");
const uninstallerPath = path.join(repoRoot, "bin", "uninstall-aftercare-skill.mjs");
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
  return fs.mkdtempSync(path.join(os.tmpdir(), "aftercare-uninstaller-"));
}

function runScript(scriptPath, args, options = {}) {
  const home = options.home || makeTempRoot();
  const env = {
    ...process.env,
    HOME: home,
    USERPROFILE: home,
    CODEX_HOME: options.codexHome || path.join(home, ".codex"),
    ...options.env
  };

  const result = spawnSync(process.execPath, [scriptPath, ...args], {
    encoding: "utf8",
    env,
    input: options.input
  });

  return { ...result, home, env };
}

function runScriptJson(scriptPath, args, options = {}) {
  const result = runScript(scriptPath, args, options);
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || `Script failed: ${args.join(" ")}`);
  }
  return { ...result, json: JSON.parse(result.stdout) };
}

test("global codex uninstall removes the installed Aftercare bundle", () => {
  const home = makeTempRoot();
  const codexHome = path.join(home, "custom-codex-home");
  const destinationRoot = path.join(codexHome, "skills");

  runScriptJson(installerPath, ["--host", "codex", "--scope", "global"], { home, codexHome });
  for (const skill of bundledSkills) {
    assert.equal(fs.existsSync(path.join(destinationRoot, skill, "SKILL.md")), true);
  }

  const result = runScriptJson(uninstallerPath, ["--host", "codex", "--scope", "global"], { home, codexHome });
  assert.deepEqual(result.json.resolved_hosts, ["codex"]);
  assert.equal(result.json.removed.length, bundledSkills.length);
  assert.equal(result.json.skipped.length, 0);

  for (const skill of bundledSkills) {
    assert.equal(fs.existsSync(path.join(destinationRoot, skill)), false);
  }
});

test("project uninstall removes only Aftercare bundle and keeps unrelated skills", () => {
  const target = makeTempRoot();
  const skillsRoot = path.join(target, ".agents", "skills");
  const customRoot = path.join(skillsRoot, "custom-skill");

  runScriptJson(installerPath, ["--host", "codex", "--scope", "project", "--target", target], {
    home: makeTempRoot()
  });

  fs.mkdirSync(customRoot, { recursive: true });
  fs.writeFileSync(path.join(customRoot, "SKILL.md"), "# custom\n");

  const result = runScriptJson(uninstallerPath, ["--host", "codex", "--scope", "project", "--target", target], {
    home: makeTempRoot()
  });

  assert.equal(result.json.target_root, target);
  assert.equal(result.json.removed.length, bundledSkills.length);
  assert.equal(fs.existsSync(customRoot), true);
  assert.equal(fs.existsSync(path.join(skillsRoot, "aftercare")), false);
  assert.equal(fs.existsSync(path.join(skillsRoot, "ac-reopen")), false);
});

test("no-arg uninstall defaults to detected-auto global flow in non-tty mode", () => {
  const home = makeTempRoot();
  const codexHome = path.join(home, ".absent-codex-home");
  const destinationRoot = path.join(home, ".cursor", "skills");
  fs.mkdirSync(path.join(home, ".cursor"), { recursive: true });

  runScriptJson(installerPath, ["--host", "cursor", "--scope", "global"], {
    home,
    codexHome,
    env: { PATH: "" }
  });

  const result = runScriptJson(uninstallerPath, [], {
    home,
    codexHome,
    env: { PATH: "" },
    input: "\n\n"
  });

  assert.equal(result.stderr.includes("Aftercare uninstaller"), true);
  assert.deepEqual(result.json.resolved_hosts, ["cursor"]);
  assert.equal(result.json.removed.length, bundledSkills.length);
  assert.equal(fs.existsSync(path.join(destinationRoot, "aftercare")), false);
  assert.equal(fs.existsSync(path.join(destinationRoot, "ac-add")), false);
});
