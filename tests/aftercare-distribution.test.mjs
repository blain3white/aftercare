import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const repoRoot = path.resolve(import.meta.dirname, "..");
const wrapperPath = path.join(repoRoot, "bin", "aftercare-installer.mjs");
const packageJson = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));
const bundledSkills = fs
  .readdirSync(path.join(repoRoot, "skills"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .filter((name) => fs.existsSync(path.join(repoRoot, "skills", name, "SKILL.md")));

function makeTempRoot() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "aftercare-distribution-"));
}

function runWrapper(args, options = {}) {
  const home = options.home || makeTempRoot();
  const env = {
    ...process.env,
    HOME: home,
    USERPROFILE: home,
    CODEX_HOME: options.codexHome || path.join(home, ".codex"),
    ...options.env
  };

  return spawnSync(process.execPath, [wrapperPath, ...args], {
    encoding: "utf8",
    env,
    input: options.input
  });
}

test("package metadata exposes public npx installer entry", () => {
  assert.equal(packageJson.name, "aftercare-installer");
  assert.equal(packageJson.private, false);
  assert.equal(packageJson.publishConfig.access, "public");
  assert.equal(packageJson.bin["aftercare-installer"], "./bin/aftercare-installer.mjs");
  assert.equal(packageJson.bin["aftercare-tools"], "./bin/aftercare-tools.cjs");
  assert.equal(packageJson.files.includes("skills"), true);
  assert.equal(packageJson.files.includes("bin"), true);
});

test("wrapper installs the bundled skill bundle by default", () => {
  const home = makeTempRoot();
  const codexHome = path.join(home, "custom-codex-home");
  const result = runWrapper(["--host", "codex", "--scope", "global"], { home, codexHome });

  assert.equal(result.status, 0, result.stderr || result.stdout);
  const json = JSON.parse(result.stdout);
  const destinationRoot = path.join(codexHome, "skills");

  assert.deepEqual(json.resolved_hosts, ["codex"]);
  for (const skill of bundledSkills) {
    assert.equal(fs.existsSync(path.join(destinationRoot, skill, "SKILL.md")), true);
  }
});

test("wrapper uninstall subcommand removes the bundled skill bundle", () => {
  const home = makeTempRoot();
  const codexHome = path.join(home, "custom-codex-home");
  const destinationRoot = path.join(codexHome, "skills");

  const install = runWrapper(["--host", "codex", "--scope", "global"], { home, codexHome });
  assert.equal(install.status, 0, install.stderr || install.stdout);

  const uninstall = runWrapper(["uninstall", "--host", "codex", "--scope", "global"], { home, codexHome });
  assert.equal(uninstall.status, 0, uninstall.stderr || uninstall.stdout);

  const json = JSON.parse(uninstall.stdout);
  assert.deepEqual(json.resolved_hosts, ["codex"]);
  assert.equal(json.removed.length, bundledSkills.length);

  for (const skill of bundledSkills) {
    assert.equal(fs.existsSync(path.join(destinationRoot, skill)), false);
  }
});
