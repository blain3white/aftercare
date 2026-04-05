import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const repoRoot = path.resolve(import.meta.dirname, "..");
const toolPath = path.join(repoRoot, "bin", "aftercare-tools.cjs");

function makeTempRoot() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "aftercare-test-"));
}

function runRaw(args) {
  return spawnSync(process.execPath, [toolPath, ...args], {
    encoding: "utf8"
  });
}

function run(args) {
  const result = runRaw(args);
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || `Command failed: ${args.join(" ")}`);
  }
  return JSON.parse(result.stdout);
}

function readJsonl(file) {
  if (!fs.existsSync(file)) {
    return [];
  }
  const text = fs.readFileSync(file, "utf8").trim();
  if (!text) {
    return [];
  }
  return text.split("\n").map((line) => JSON.parse(line));
}

test("init-repo creates foundational and compatibility runtime structure", () => {
  const root = makeTempRoot();
  const staleStateFile = path.join(root, ".aftercare", "state.json");
  fs.mkdirSync(path.dirname(staleStateFile), { recursive: true });
  fs.writeFileSync(staleStateFile, "{\"stale\":true}\n");

  const output = run(["init-repo", root]);
  assert.equal(output.initialized, true);
  assert.equal(fs.existsSync(path.join(root, ".aftercare", "OVERVIEW.md")), true);
  assert.equal(fs.existsSync(path.join(root, ".aftercare", "STATE.md")), true);
  assert.equal(fs.existsSync(path.join(root, ".aftercare", "history", "README.md")), true);
  assert.equal(fs.existsSync(path.join(root, ".aftercare", "history", "scans")), true);
  assert.equal(fs.existsSync(path.join(root, ".aftercare", "history", "updates")), true);
  assert.equal(fs.existsSync(path.join(root, ".aftercare", "history", "events")), true);
  assert.equal(fs.existsSync(path.join(root, ".aftercare", "history", "events", "events.jsonl")), true);
  assert.equal(fs.existsSync(path.join(root, ".aftercare", "state.json")), false);
  assert.equal(fs.existsSync(path.join(root, ".aftercare", "queue-view.json")), true);
  assert.equal(fs.existsSync(path.join(root, ".aftercare", "logs", "events.jsonl")), true);
  assert.equal(fs.existsSync(path.join(root, ".aftercare", "reports")), true);
});

test("add-ticket records queued tickets and mirrors durable events", () => {
  const root = makeTempRoot();
  const ticket = run([
    "add-ticket",
    "--root",
    root,
    "--title",
    "capture follow-up issue",
    "--priority",
    "P1",
    "--area",
    "ui"
  ]);

  assert.equal(ticket.status, "queued");

  const historyEvents = readJsonl(path.join(root, ".aftercare", "history", "events", "events.jsonl"));
  const compatEvents = readJsonl(path.join(root, ".aftercare", "logs", "events.jsonl"));
  assert.equal(historyEvents.at(-1).type, "ticket_added");
  assert.equal(historyEvents.at(-1).ticket_id, ticket.id);
  assert.equal(compatEvents.at(-1).type, "ticket_added");

  const summary = run(["summary", root]);
  assert.equal(summary.counts.queued, 1);
  assert.equal(summary.next_ticket_id, ticket.id);
});

test("manual state transitions validate lifecycle and allow acceptance retries through reopen", () => {
  const root = makeTempRoot();
  const ticket = run([
    "add-ticket",
    "--root",
    root,
    "--title",
    "resolve externally",
    "--priority",
    "P1",
    "--area",
    "docs"
  ]);

  const done = run(["done", ticket.id, root, "--reason", "resolved outside queue"]);
  assert.equal(done.status, "done");

  const historyEvents = readJsonl(path.join(root, ".aftercare", "history", "events", "events.jsonl"));
  assert.equal(historyEvents.at(-1).type, "ticket_done");

  const failed = runRaw(["block", ticket.id, root, "--reason", "should not block a done ticket"]);
  assert.notEqual(failed.status, 0);
  assert.match(failed.stderr, /Illegal transition/);

  const reopened = run(["reopen", ticket.id, root, "--reason", "acceptance failed", "--force-next", "true"]);
  assert.equal(reopened.status, "queued");
  assert.equal(reopened.force_next, true);

  const pick = run(["pick-next", root]);
  assert.equal(pick.next_ticket.id, ticket.id);
  assert.equal(pick.selection_mode, "forced_next");

  const refreshedEvents = readJsonl(path.join(root, ".aftercare", "history", "events", "events.jsonl"));
  assert.equal(refreshedEvents.some((event) => event.type === "ticket_reopened"), true);
  assert.equal(refreshedEvents.some((event) => event.type === "ticket_force_next_set"), true);
});

test("list and summary expose operator-friendly read models", () => {
  const root = makeTempRoot();
  const low = run(["add-ticket", "--root", root, "--title", "low", "--priority", "P2", "--area", "ui"]);
  const high = run(["add-ticket", "--root", root, "--title", "high", "--priority", "P0", "--area", "logic"]);
  run(["add-ticket", "--root", root, "--title", "mid", "--priority", "P1", "--area", "docs"]);
  run(["defer", low.id, root, "--reason", "later"]);

  const list = run(["list", root]);
  assert.equal(list.counts.queued, 2);
  assert.equal(list.counts.deferred, 1);
  assert.equal(list.active_ticket, null);
  assert.equal(list.top_queued_candidate.id, high.id);
  assert.equal(list.queued_by_priority.P0[0].id, high.id);
  assert.equal(list.deferred[0].id, low.id);

  const summary = run(["summary", root]);
  assert.equal(summary.next_ticket_id, high.id);
  assert.equal(summary.active_ticket_id, null);

  const stateText = fs.readFileSync(path.join(root, ".aftercare", "STATE.md"), "utf8");
  assert.match(stateText, /Next candidate:/);
});

test("pick-next is read-only and start claims explicitly with single-active guards", () => {
  const root = makeTempRoot();
  const low = run(["add-ticket", "--root", root, "--title", "lower", "--priority", "P2", "--area", "ui"]);
  const high = run(["add-ticket", "--root", root, "--title", "higher", "--priority", "P0", "--area", "logic"]);

  const next = run(["pick-next", root]);
  assert.equal(next.next_ticket.id, high.id);

  const listBeforeStart = run(["list", root]);
  assert.equal(listBeforeStart.active_ticket, null);
  assert.equal(listBeforeStart.counts.queued, 2);

  const started = run(["start", low.id, root]);
  assert.equal(started.started, true);
  assert.equal(started.ticket_status, "in_progress");
  assert.equal(started.manual_override, true);

  const guardedPick = run(["pick-next", root]);
  assert.equal(guardedPick.reason, "active_ticket_exists");
  assert.equal(guardedPick.active_ticket.id, low.id);
  assert.equal(guardedPick.next_ticket.id, high.id);

  const guardedStart = run(["start", high.id, root]);
  assert.equal(guardedStart.started, false);
  assert.equal(guardedStart.reason, "active_ticket_exists");
  assert.equal(guardedStart.active_ticket.id, low.id);
});

test("run-next remains a transitional helper and sync-project still recovers markdown summary data", () => {
  const root = makeTempRoot();
  run(["add-ticket", "--root", root, "--title", "first follow-up", "--priority", "P1", "--area", "docs"]);
  run(["add-ticket", "--root", root, "--title", "second follow-up", "--priority", "P2", "--area", "ui"]);

  const loop = run(["run-loop", root, "--simulate", "done", "--max-runs", "5"]);
  assert.equal(loop.completed_runs, 2);
  assert.equal(loop.remaining_queued, 0);

  const sync = run(["sync-project", root]);
  assert.equal(fs.existsSync(sync.report_file), true);
  assert.equal(fs.existsSync(sync.output_file), true);

  const reportText = fs.readFileSync(sync.report_file, "utf8");
  const outputText = fs.readFileSync(sync.output_file, "utf8");
  assert.match(reportText, /# Aftercare Summary/);
  assert.match(outputText, /## Completed/);
  assert.match(outputText, /first follow-up/);
  assert.match(outputText, /second follow-up/);
});


test("mixed ticket types share one queue and expose type-aware views", () => {
  const root = makeTempRoot();
  const fix = run(["add-ticket", "--root", root, "--title", "fix nav overflow", "--type", "fix", "--priority", "P2", "--area", "ui"]);
  const deploy = run(["add-ticket", "--root", root, "--title", "deploy hotfix", "--type", "deploy", "--priority", "P0", "--area", "release"]);
  const review = run(["add-ticket", "--root", root, "--title", "review checkout diff", "--type", "review", "--priority", "P1", "--area", "code"]);
  const testTicket = run(["add-ticket", "--root", root, "--title", "qa smoke pass", "--type", "qa", "--priority", "P1", "--area", "qa", "--force-next", "true"]);

  assert.equal(fix.ticket_type, "fix");
  assert.equal(deploy.ticket_type, "deploy");
  assert.equal(review.ticket_type, "review");
  assert.equal(testTicket.ticket_type, "test");
  assert.equal(testTicket.force_next, true);

  const list = run(["list", root]);
  assert.equal(list.counts.queued, 4);
  assert.equal(list.counts_by_type.fix, 1);
  assert.equal(list.counts_by_type.test, 1);
  assert.equal(list.counts_by_type.review, 1);
  assert.equal(list.counts_by_type.deploy, 1);
  assert.equal(list.forced_next_ticket.id, testTicket.id);
  assert.equal(list.top_queued_candidate.id, testTicket.id);
  assert.equal(list.queued_by_type.fix[0].id, fix.id);
  assert.equal(list.queued_by_type.test[0].id, testTicket.id);
  assert.equal(list.queued_by_type.review[0].id, review.id);
  assert.equal(list.queued_by_type.deploy[0].id, deploy.id);

  const pick = run(["pick-next", root]);
  assert.equal(pick.next_ticket.id, testTicket.id);
  assert.equal(pick.selection_mode, "forced_next");

  const summary = run(["summary", root]);
  assert.equal(summary.forced_next_ticket_id, testTicket.id);
  assert.equal(summary.next_ticket_id, testTicket.id);
});

test("force-next reorders the queued lane without preempting the active ticket", () => {
  const root = makeTempRoot();
  const active = run(["add-ticket", "--root", root, "--title", "fix billing edge case", "--type", "fix", "--priority", "P1", "--area", "logic"]);
  const deploy = run(["add-ticket", "--root", root, "--title", "deploy release candidate", "--type", "release", "--priority", "P0", "--area", "release"]);
  const review = run(["add-ticket", "--root", root, "--title", "review auth patch", "--type", "review", "--priority", "P2", "--area", "code"]);

  const started = run(["start", active.id, root]);
  assert.equal(started.started, true);

  const forced = run(["force-next", review.id, root]);
  assert.equal(forced.force_next, true);
  assert.equal(forced.ticket_type, "review");

  const whileActive = run(["pick-next", root]);
  assert.equal(whileActive.reason, "active_ticket_exists");
  assert.equal(whileActive.active_ticket.id, active.id);
  assert.equal(whileActive.forced_next_ticket.id, review.id);
  assert.equal(whileActive.next_ticket.id, review.id);
  assert.equal(whileActive.selection_mode, "forced_next");

  const addedWhileActive = run(["add-ticket", "--root", root, "--title", "run smoke verification", "--type", "test", "--priority", "P1", "--area", "qa", "--force-next", "true"]);
  assert.equal(addedWhileActive.ticket_type, "test");
  assert.equal(addedWhileActive.force_next, true);

  const listWhileActive = run(["list", root]);
  assert.equal(listWhileActive.active_ticket.id, active.id);
  assert.equal(listWhileActive.forced_next_ticket.id, addedWhileActive.id);
  assert.equal(listWhileActive.top_queued_candidate.id, addedWhileActive.id);
  assert.equal(listWhileActive.queued_by_type.test[0].id, addedWhileActive.id);

  run(["done", active.id, root, "--reason", "fixed and verified"]);

  const afterDonePick = run(["pick-next", root]);
  assert.equal(afterDonePick.reason, null);
  assert.equal(afterDonePick.next_ticket.id, addedWhileActive.id);
  assert.equal(afterDonePick.selection_mode, "forced_next");

  const startForced = run(["start", addedWhileActive.id, root]);
  assert.equal(startForced.started, true);

  const runningSummary = run(["summary", root]);
  assert.equal(runningSummary.active_ticket_id, addedWhileActive.id);
  assert.equal(runningSummary.forced_next_ticket_id, null);
  assert.equal(runningSummary.next_ticket_id, deploy.id);
});


test("help view exposes the canonical command surface without aliases", () => {
  const root = makeTempRoot();
  const low = run(["add-ticket", "--root", root, "--title", "low priority bug", "--type", "fix", "--priority", "P2", "--area", "ui"]);
  const high = run(["add-ticket", "--root", root, "--title", "review release diff", "--type", "review", "--priority", "P1", "--area", "code"]);

  const help = run(["help"]);
  assert.equal(Object.hasOwn(help, "aliases"), false);
  assert.deepEqual(help.simple_flow, ["init-repo", "add-ticket", "run-loop", "reopen", "sync-project"]);
  assert.match(help.selection_rule.join(">"), /force_next/);
  assert.equal(help.explicit_skills.includes("ac-help"), true);
  assert.equal(help.explicit_skills.includes("ac-pick-next"), true);
  assert.equal(help.explicit_skills.includes("ac-start"), true);
  assert.equal(help.explicit_skills.includes("ac-force-next"), true);
  assert.equal(help.explicit_skills.includes("ac-reopen"), true);
  assert.equal(help.explicit_skills.includes("ac-next"), false);
  assert.equal(help.explicit_skills.includes("ac-claim"), false);
  assert.equal(help.explicit_skills.includes("ac-promote"), false);

  const next = run(["pick-next", root]);
  assert.equal(next.next_ticket.id, high.id);

  const promoted = run(["force-next", low.id, root]);
  assert.equal(promoted.force_next, true);

  const afterPromote = run(["pick-next", root]);
  assert.equal(afterPromote.next_ticket.id, low.id);
  assert.equal(afterPromote.selection_mode, "forced_next");

  const completed = run(["done", low.id, root, "--reason", "closed as duplicate"]);
  assert.equal(completed.status, "done");

  const synced = run(["sync-project", root]);
  assert.equal(fs.existsSync(synced.output_file), true);

  const removedAlias = runRaw(["next", root]);
  assert.notEqual(removedAlias.status, 0);
});


test("new tickets use AC sequence ids and legacy ids still advance correctly", () => {
  const root = makeTempRoot();
  run(["add-ticket", "--root", root, "--title", "first new id", "--priority", "P1", "--area", "ui"]);

  let tickets = readJsonl(path.join(root, ".aftercare", "tickets.jsonl"));
  assert.equal(tickets[0].id, "AC-0001");

  fs.writeFileSync(
    path.join(root, ".aftercare", "tickets.jsonl"),
    [
      JSON.stringify({
        id: "AC-2026-0007",
        title: "legacy ticket",
        project: path.basename(root),
        priority: "P1",
        area: "ui",
        status: "done",
        source: "manual",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
    ].join("\n") + "\n"
  );

  const next = run(["add-ticket", "--root", root, "--title", "after legacy", "--priority", "P1", "--area", "ui"]);
  assert.equal(next.id, "AC-0008");
});
