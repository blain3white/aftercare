#!/usr/bin/env node

import { runCli as runInstallCli } from "./install-aftercare-skill.mjs";
import { runCli as runUninstallCli } from "./uninstall-aftercare-skill.mjs";

function usage() {
  console.error(
    [
      "Aftercare installer",
      "",
      "Usage:",
      "  npx aftercare-installer@latest",
      "  npx aftercare-installer@latest --host codex --scope global",
      "  npx aftercare-installer@latest install --host claude --scope project --target /path/to/project",
      "  npx aftercare-installer@latest uninstall --host codex --scope global",
      "",
      "Subcommands:",
      "  install      Install the bundled Aftercare skill bundle (default)",
      "  uninstall    Remove the bundled Aftercare skill bundle"
    ].join("\n")
  );
}

async function main() {
  const argv = process.argv.slice(2);
  const [command, ...rest] = argv;

  if (!command) {
    await runInstallCli([]);
    return;
  }

  if (command === "install") {
    await runInstallCli(rest);
    return;
  }

  if (command === "uninstall") {
    await runUninstallCli(rest);
    return;
  }

  if (command === "help") {
    usage();
    return;
  }

  if (command === "-h" || command === "--help") {
    await runInstallCli([command, ...rest]);
    return;
  }

  await runInstallCli(argv);
}

(async () => {
  try {
    await main();
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
})();
