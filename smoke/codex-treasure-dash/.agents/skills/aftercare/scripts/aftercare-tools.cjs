#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const PRIORITY_ORDER = { P0: 0, P1: 1, P2: 2 };
const TICKET_TYPES = ["fix", "test", "review", "deploy"];
const TICKET_TYPE_ALIASES = {
  fix: "fix",
  bug: "fix",
  bugfix: "fix",
  repair: "fix",
  test: "test",
  qa: "test",
  review: "review",
  code_review: "review",
  "code-review": "review",
  deploy: "deploy",
  release: "deploy",
  ship: "deploy"
};
const STATUS_BUCKETS = ["queued", "in_progress", "blocked", "done", "deferred", "cancelled"];
const MANUAL_TRANSITIONS = {
  queued: new Set(["blocked", "done", "deferred", "cancelled"]),
  in_progress: new Set(["blocked", "done", "deferred", "cancelled"]),
  blocked: new Set(["done", "deferred", "cancelled"]),
  deferred: new Set(["cancelled"]),
  done: new Set(),
  cancelled: new Set()
};

function usage() {
  console.error(
    [
      "Aftercare tools",
      "",
      "Usage:",
      "  node ./bin/aftercare-tools.cjs init-repo [root]",
      "  node ./bin/aftercare-tools.cjs add-ticket --title <text> [--root .] [--type fix|test|review|deploy] [--priority P1] [--area general] [--project repo-name] [--force-next true]",
      "  node ./bin/aftercare-tools.cjs list [root]",
      "  node ./bin/aftercare-tools.cjs show <ticket-id> [root]",
      "  node ./bin/aftercare-tools.cjs pick-next [root]",
      "  node ./bin/aftercare-tools.cjs start <ticket-id> [root]",
      "  node ./bin/aftercare-tools.cjs force-next <ticket-id> [root]",
      "  node ./bin/aftercare-tools.cjs reopen <ticket-id> [root] [--reason <text>] [--force-next true]",
      "  node ./bin/aftercare-tools.cjs block <ticket-id> [root] [--reason <text>]",
      "  node ./bin/aftercare-tools.cjs done <ticket-id> [root] [--reason <text>]",
      "  node ./bin/aftercare-tools.cjs defer <ticket-id> [root] [--reason <text>]",
      "  node ./bin/aftercare-tools.cjs cancel <ticket-id> [root] [--reason <text>]",
      "  node ./bin/aftercare-tools.cjs run-next [root] [--simulate done|blocked] [--summary <text>]",
      "  node ./bin/aftercare-tools.cjs run-loop [root] [--simulate done|blocked] [--max-runs 10]",
      "  node ./bin/aftercare-tools.cjs summary [root]",
      "  node ./bin/aftercare-tools.cjs sync-project [root] [--output .planning/AFTERCARE-SUMMARY.md]",
      "  node ./bin/aftercare-tools.cjs help",
    ].join("\n")
  );
}

function parseArgs(argv) {
  const result = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const part = argv[i];
    if (part.startsWith("--")) {
      const key = part.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        result[key] = true;
      } else {
        result[key] = next;
        i += 1;
      }
    } else {
      result._.push(part);
    }
  }
  return result;
}

function resolveRoot(rootArg) {
  return path.resolve(rootArg || ".");
}

function aftercareDir(root) {
  return path.join(root, ".aftercare");
}

function historyEventsFile(root) {
  return path.join(aftercareDir(root), "history", "events", "events.jsonl");
}

function compatEventsFile(root) {
  return path.join(aftercareDir(root), "logs", "events.jsonl");
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeJson(file, value) {
  const dir = path.dirname(file);
  ensureDir(dir);
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`);
  fs.renameSync(temp, file);
}

function writeText(file, value) {
  const dir = path.dirname(file);
  ensureDir(dir);
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(temp, value);
  fs.renameSync(temp, file);
}

function writeTextIfMissing(file, value) {
  if (!fs.existsSync(file)) {
    writeText(file, value);
  }
}

function readJson(file, fallback) {
  if (!fs.existsSync(file)) {
    return fallback;
  }
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function readJsonl(file) {
  if (!fs.existsSync(file)) {
    return [];
  }
  const text = fs.readFileSync(file, "utf8").trim();
  if (!text) {
    return [];
  }
  return text
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function writeJsonl(file, rows) {
  ensureDir(path.dirname(file));
  const payload = rows.length ? `${rows.map((row) => JSON.stringify(row)).join("\n")}\n` : "";
  fs.writeFileSync(file, payload);
}

function appendJsonl(file, row) {
  ensureDir(path.dirname(file));
  fs.appendFileSync(file, `${JSON.stringify(row)}\n`);
}

function nowIso() {
  return new Date().toISOString();
}

function ticketSummary(ticket) {
  if (!ticket) {
    return null;
  }

  return {
    id: ticket.id,
    title: ticket.title,
    ticket_type: ticket.ticket_type,
    priority: ticket.priority,
    status: ticket.status,
    area: ticket.area,
    force_next: Boolean(ticket.force_next),
    created_at: ticket.created_at,
    updated_at: ticket.updated_at
  };
}

function ticketLabel(ticket) {
  return ticket ? `${ticket.id} — ${ticket.title}` : "(none)";
}

function defaultState(root) {
  return {
    schema_version: 2,
    project: path.basename(root),
    generated_at: nowIso(),
    active_ticket_id: null,
    active_ticket_title: null,
    next_ticket_id: null,
    next_ticket_title: null,
    next_ticket_type: null,
    forced_next_ticket_id: null,
    counts: Object.fromEntries(STATUS_BUCKETS.map((bucket) => [bucket, 0])),
    counts_by_type: Object.fromEntries(TICKET_TYPES.map((type) => [type, 0])),
    recent_done_ids: []
  };
}

function defaultQueueView(root) {
  return {
    schema_version: 2,
    project: path.basename(root),
    generated_at: nowIso(),
    active_ticket_id: null,
    top_queued_candidate_id: null,
    forced_next_ticket_id: null,
    counts: Object.fromEntries(STATUS_BUCKETS.map((bucket) => [bucket, 0])),
    counts_by_type: Object.fromEntries(TICKET_TYPES.map((type) => [type, 0])),
    queued_by_priority: { P0: [], P1: [], P2: [] },
    queued_by_type: Object.fromEntries(TICKET_TYPES.map((type) => [type, []])),
    blocked: [],
    deferred: [],
    recent_done: []
  };
}

function seedOverviewMarkdown(root) {
  const project = path.basename(root);
  return [
    "# OVERVIEW",
    "",
    "## What This Project Is",
    "",
    `${project} uses Aftercare to separate post-build stabilization work from the main build flow.`,
    "",
    "## Build Shape",
    "",
    "- hybrid",
    "",
    "## Delivery Topology",
    "",
    "- Main build artifacts live outside `.aftercare/`.",
    "- Post-build scans, tickets, updates, and events live inside `.aftercare/`.",
    "",
    "## Canonical Truth Sources",
    "",
    "- `.aftercare/OVERVIEW.md`",
    "- `.aftercare/STATE.md`",
    "- `.aftercare/tickets.jsonl`",
    "",
    "## Truth Hierarchy",
    "",
    "- Foundational: overview, state, tickets, history",
    "- Derived: state.json, queue-view.json, reports",
    "- Transitional: runs, packages, logs/events.jsonl",
    "",
    "## Recurring Friction",
    "",
    "- Follow-up issues appear after delivery.",
    "- Cleanup work can pollute the main build lane if it is not separated.",
    "",
    "## Structural Gaps",
    "",
    "- Early milestones may still rely on derived compatibility helpers.",
    "- Scanner coverage may remain lightweight until later phases expand it.",
    "",
    "## Recommended Reading Order",
    "",
    "1. `OVERVIEW.md`",
    "2. `STATE.md`",
    "3. `tickets.jsonl`",
    "4. `history/`",
    ""
  ].join("\n");
}

function historyReadmeMarkdown() {
  return [
    "# History",
    "",
    "This directory stores append-only trajectory data for Aftercare.",
    "",
    "- `scans/` stores scan outputs and snapshots.",
    "- `updates/` stores meaningful ticket progress records.",
    "- `events/` stores lifecycle and system events.",
    "",
    "During Phase 1, queue-era helpers such as `runs/`, `packages/`, and",
    "`logs/events.jsonl` remain transitional compatibility artifacts.",
    ""
  ].join("\n");
}

function parsePlanningState(root) {
  const planningStateFile = path.join(root, ".planning", "STATE.md");
  if (!fs.existsSync(planningStateFile)) {
    return {
      focus: "Review current aftercare signals",
      blockers: [],
      nextMoves: ["Review queued tickets", "Update current state", "Run the next aftercare action"]
    };
  }

  const text = fs.readFileSync(planningStateFile, "utf8");
  const lines = text.split("\n");
  const focusMatch =
    text.match(/\*\*Current focus:\*\*\s*(.+)/i) ||
    text.match(/^- Current focus:\s*(.+)/im) ||
    text.match(/^Current focus:\s*(.+)/im);

  const blockers = [];
  const nextMoves = [];
  let section = "";

  for (const line of lines) {
    if (line.startsWith("## ")) {
      section = line.trim();
      continue;
    }

    if (section === "## Open Risks" && line.trim().startsWith("- ")) {
      blockers.push(line.trim().slice(2));
    }

    if (section === "## Next Logical Steps") {
      const numbered = line.match(/^\d+\.\s+(.+)/);
      if (numbered) {
        nextMoves.push(numbered[1].trim());
      }
    }
  }

  return {
    focus: focusMatch ? focusMatch[1].trim() : "Review current aftercare signals",
    blockers,
    nextMoves:
      nextMoves.length > 0 ? nextMoves : ["Review queued tickets", "Update current state", "Run the next aftercare action"]
  };
}

function stateMarkdown(root, snapshot, reason) {
  const planning = parsePlanningState(root);
  const blockerLines =
    planning.blockers.length > 0 ? planning.blockers.map((item) => `- ${item}`) : ["- (none)"];
  const forcedNextLine = snapshot.forced_next_ticket
    ? `- Forced next candidate: ${ticketLabel(snapshot.forced_next_ticket)}`
    : "- Forced next candidate: (none)";

  return [
    "# STATE",
    "",
    "## Current focus",
    "",
    `- Current focus: ${planning.focus}`,
    `- Active ticket or lane: ${ticketLabel(snapshot.active_ticket)}`,
    `- Next candidate: ${ticketLabel(snapshot.next_ticket)}`,
    `- Source: ${fs.existsSync(path.join(root, ".planning", "STATE.md")) ? ".planning/STATE.md" : "local runtime state"}`,
    "",
    "## Queue Snapshot",
    "",
    ...STATUS_BUCKETS.map((status) => `- ${status}: ${snapshot.counts[status]}`),
    "",
    "## Current Blockers",
    "",
    ...blockerLines,
    "",
    "## Latest Signals",
    "",
    `- last sync reason: ${reason || "runtime_update"}`,
    `- active_ticket_id: ${snapshot.active_ticket_id || "(none)"}`,
    `- next_ticket_id: ${snapshot.next_ticket_id || "(none)"}`,
    forcedNextLine,
    "- queue mode: single-active, non-preemptive",
    "",
    "## Next moves",
    "",
    ...planning.nextMoves.map((item, index) => `${index + 1}. ${item}`),
    ""
  ].join("\n");
}

function ensureRuntimeFiles(root) {
  const acDir = aftercareDir(root);
  ensureDir(acDir);
  ensureDir(path.join(acDir, "history"));
  ensureDir(path.join(acDir, "history", "scans"));
  ensureDir(path.join(acDir, "history", "updates"));
  ensureDir(path.join(acDir, "history", "events"));
  ensureDir(path.join(acDir, "runs"));
  ensureDir(path.join(acDir, "logs"));
  ensureDir(path.join(acDir, "packages"));
  ensureDir(path.join(acDir, "reports"));

  const ticketsFile = path.join(acDir, "tickets.jsonl");
  if (!fs.existsSync(ticketsFile)) {
    fs.writeFileSync(ticketsFile, "");
  }

  const stateFile = path.join(acDir, "state.json");
  if (!fs.existsSync(stateFile)) {
    writeJson(stateFile, defaultState(root));
  }

  const queueViewFile = path.join(acDir, "queue-view.json");
  if (!fs.existsSync(queueViewFile)) {
    writeJson(queueViewFile, defaultQueueView(root));
  }

  const compatFile = compatEventsFile(root);
  if (!fs.existsSync(compatFile)) {
    fs.writeFileSync(compatFile, "");
  }

  const historyFile = historyEventsFile(root);
  if (!fs.existsSync(historyFile)) {
    fs.writeFileSync(historyFile, "");
  }

  writeTextIfMissing(path.join(acDir, "OVERVIEW.md"), seedOverviewMarkdown(root));
  writeTextIfMissing(path.join(acDir, "history", "README.md"), historyReadmeMarkdown());
}

function initRepo(root) {
  const acDir = aftercareDir(root);
  ensureRuntimeFiles(root);
  syncDerivedState(root, "init");
  return {
    root,
    aftercare_dir: acDir,
    initialized: true
  };
}

function normalizeTicketType(value) {
  const normalized = String(value || "fix").trim().toLowerCase();
  return TICKET_TYPE_ALIASES[normalized] || null;
}

function defaultExecutorFamilyForType(ticketType) {
  return {
    fix: "general",
    test: "qa",
    review: "reviewer",
    deploy: "release"
  }[ticketType] || "general";
}

function defaultExecutionProfileForType(ticketType) {
  return {
    fix: "repair",
    test: "verify",
    review: "review",
    deploy: "deploy"
  }[ticketType] || "repair";
}

function isTruthyFlag(value) {
  return value === true || value === "true" || value === "1" || value === "yes";
}

function normalizeTicket(ticket) {
  const ticketType = normalizeTicketType(ticket.ticket_type || ticket.type || "fix") || "fix";
  const forceNext = Boolean(ticket.force_next) && ticket.status === "queued";
  return {
    attempt_count: 0,
    context_refs: [],
    acceptance: [],
    notes: "",
    executor_family: defaultExecutorFamilyForType(ticketType),
    execution_profile: defaultExecutionProfileForType(ticketType),
    last_run_id: null,
    force_next: false,
    forced_at: null,
    ticket_type: ticketType,
    ...ticket,
    ticket_type: normalizeTicketType(ticket.ticket_type || ticket.type || ticketType) || "fix",
    executor_family: ticket.executor_family || defaultExecutorFamilyForType(ticketType),
    execution_profile: ticket.execution_profile || defaultExecutionProfileForType(ticketType),
    force_next: forceNext,
    forced_at: forceNext ? ticket.forced_at || ticket.updated_at || ticket.created_at || null : null
  };
}

function compareTickets(a, b) {
  const aForced = a.status === "queued" && a.force_next ? 0 : 1;
  const bForced = b.status === "queued" && b.force_next ? 0 : 1;
  if (aForced !== bForced) {
    return aForced - bForced;
  }

  if (aForced === 0 && bForced === 0) {
    const aForcedAt = Date.parse(a.forced_at || a.updated_at || a.created_at || 0);
    const bForcedAt = Date.parse(b.forced_at || b.updated_at || b.created_at || 0);
    if (aForcedAt !== bForcedAt) {
      return aForcedAt - bForcedAt;
    }
  }

  const aPriority = PRIORITY_ORDER[a.priority] ?? 99;
  const bPriority = PRIORITY_ORDER[b.priority] ?? 99;
  if (aPriority !== bPriority) {
    return aPriority - bPriority;
  }
  const aTime = Date.parse(a.created_at || 0);
  const bTime = Date.parse(b.created_at || 0);
  return aTime - bTime;
}

function nextTicket(tickets) {
  return tickets.filter((ticket) => ticket.status === "queued").sort(compareTickets)[0] || null;
}

function readTickets(root) {
  ensureRuntimeFiles(root);
  return readJsonl(path.join(aftercareDir(root), "tickets.jsonl")).map(normalizeTicket);
}

function writeTickets(root, tickets) {
  writeJsonl(path.join(aftercareDir(root), "tickets.jsonl"), tickets.map(normalizeTicket));
}

function countsByTypeFromTickets(tickets) {
  const counts = Object.fromEntries(TICKET_TYPES.map((type) => [type, 0]));
  for (const ticket of tickets) {
    if (counts[ticket.ticket_type] !== undefined) {
      counts[ticket.ticket_type] += 1;
    }
  }
  return counts;
}

function queuedByTypeFromTickets(tickets) {
  const buckets = Object.fromEntries(TICKET_TYPES.map((type) => [type, []]));
  for (const ticket of tickets) {
    if (ticket.status === "queued" && buckets[ticket.ticket_type]) {
      buckets[ticket.ticket_type].push(ticket);
    }
  }
  for (const type of TICKET_TYPES) {
    buckets[type].sort(compareTickets);
  }
  return buckets;
}

function deriveSnapshot(root) {
  const tickets = readTickets(root).sort(compareTickets);
  const counts = Object.fromEntries(STATUS_BUCKETS.map((bucket) => [bucket, 0]));

  for (const ticket of tickets) {
    if (counts[ticket.status] !== undefined) {
      counts[ticket.status] += 1;
    }
  }

  const activeTicket = tickets.find((ticket) => ticket.status === "in_progress") || null;
  const nextQueued = nextTicket(tickets);
  const forcedNextTicket = tickets.find((ticket) => ticket.status === "queued" && ticket.force_next) || null;

  return {
    tickets,
    counts,
    counts_by_type: countsByTypeFromTickets(tickets),
    active_ticket: activeTicket,
    active_ticket_id: activeTicket ? activeTicket.id : null,
    next_ticket: nextQueued,
    next_ticket_id: nextQueued ? nextQueued.id : null,
    forced_next_ticket: forcedNextTicket,
    forced_next_ticket_id: forcedNextTicket ? forcedNextTicket.id : null,
    queued_by_priority: {
      P0: tickets.filter((ticket) => ticket.status === "queued" && ticket.priority === "P0").sort(compareTickets),
      P1: tickets.filter((ticket) => ticket.status === "queued" && ticket.priority === "P1").sort(compareTickets),
      P2: tickets.filter((ticket) => ticket.status === "queued" && ticket.priority === "P2").sort(compareTickets)
    },
    queued_by_type: queuedByTypeFromTickets(tickets),
    blocked: tickets.filter((ticket) => ticket.status === "blocked"),
    deferred: tickets.filter((ticket) => ticket.status === "deferred"),
    recent_done: tickets
      .filter((ticket) => ticket.status === "done")
      .sort((a, b) => Date.parse(b.updated_at || b.created_at || 0) - Date.parse(a.updated_at || a.created_at || 0))
      .slice(0, 10)
  };
}

function syncDerivedState(root, reason) {
  ensureRuntimeFiles(root);
  const acDir = aftercareDir(root);
  const snapshot = deriveSnapshot(root);

  const state = {
    schema_version: 2,
    project: path.basename(root),
    generated_at: nowIso(),
    reason,
    active_ticket_id: snapshot.active_ticket_id,
    active_ticket_title: snapshot.active_ticket ? snapshot.active_ticket.title : null,
    next_ticket_id: snapshot.next_ticket_id,
    next_ticket_title: snapshot.next_ticket ? snapshot.next_ticket.title : null,
    next_ticket_type: snapshot.next_ticket ? snapshot.next_ticket.ticket_type : null,
    forced_next_ticket_id: snapshot.forced_next_ticket_id,
    counts: snapshot.counts,
    counts_by_type: snapshot.counts_by_type,
    recent_done_ids: snapshot.recent_done.map((ticket) => ticket.id)
  };

  const queueView = {
    schema_version: 2,
    project: path.basename(root),
    generated_at: nowIso(),
    active_ticket_id: snapshot.active_ticket_id,
    top_queued_candidate_id: snapshot.next_ticket_id,
    forced_next_ticket_id: snapshot.forced_next_ticket_id,
    counts: snapshot.counts,
    counts_by_type: snapshot.counts_by_type,
    queued_by_priority: {
      P0: snapshot.queued_by_priority.P0.map(ticketSummary),
      P1: snapshot.queued_by_priority.P1.map(ticketSummary),
      P2: snapshot.queued_by_priority.P2.map(ticketSummary)
    },
    queued_by_type: Object.fromEntries(TICKET_TYPES.map((type) => [type, snapshot.queued_by_type[type].map(ticketSummary)])),
    blocked: snapshot.blocked.map(ticketSummary),
    deferred: snapshot.deferred.map(ticketSummary),
    recent_done: snapshot.recent_done.map(ticketSummary)
  };

  writeJson(path.join(acDir, "state.json"), state);
  writeJson(path.join(acDir, "queue-view.json"), queueView);
  writeText(path.join(acDir, "STATE.md"), stateMarkdown(root, snapshot, reason));
  return { state, queueView, snapshot };
}

function nextTicketId(existing) {
  const max = existing.reduce((current, ticket) => {
    const match = /^AC-(?:\d{4}-)?(\d+)$/.exec(ticket.id || "");
    return match ? Math.max(current, Number(match[1])) : current;
  }, 0);
  return `AC-${String(max + 1).padStart(4, "0")}`;
}

function nextRunId(root) {
  const year = new Date().getUTCFullYear();
  const runDir = path.join(aftercareDir(root), "runs");
  ensureDir(runDir);
  const max = fs.readdirSync(runDir).reduce((current, file) => {
    const match = /^AC-RUN-\d{4}-(\d+)\.json$/.exec(file);
    return match ? Math.max(current, Number(match[1])) : current;
  }, 0);
  return `AC-RUN-${year}-${String(max + 1).padStart(4, "0")}`;
}

function nextEventId(root) {
  const year = new Date().getUTCFullYear();
  const max = readJsonl(historyEventsFile(root)).reduce((current, event) => {
    const match = /^AC-EVT-\d{4}-(\d+)$/.exec(event.id || "");
    return match ? Math.max(current, Number(match[1])) : current;
  }, 0);
  return `AC-EVT-${year}-${String(max + 1).padStart(4, "0")}`;
}

function recordEvent(root, event) {
  ensureRuntimeFiles(root);
  const normalized = {
    id: event.id || nextEventId(root),
    created_at: event.created_at || nowIso(),
    type: event.type,
    ref_id: event.ref_id || event.ticket_id || event.run_id || null,
    ...event
  };

  appendJsonl(historyEventsFile(root), normalized);
  appendJsonl(compatEventsFile(root), normalized);
  return normalized;
}

function applyForceNextSelection(tickets, targetId, timestamp) {
  return tickets.map((ticket) =>
    normalizeTicket({
      ...ticket,
      force_next: ticket.id === targetId && ticket.status === "queued",
      forced_at: ticket.id === targetId && ticket.status === "queued" ? timestamp : null
    })
  );
}

function addTicket(root, args) {
  initRepo(root);
  if (!args.title) {
    throw new Error("Missing required flag: --title");
  }

  const ticketType = normalizeTicketType(args.type || args["ticket-type"] || "fix");
  if (!ticketType || !TICKET_TYPES.includes(ticketType)) {
    throw new Error("Unsupported ticket type: " + (args.type || args["ticket-type"] || ""));
  }

  const existing = readTickets(root);
  const timestamp = nowIso();
  const forceNext = isTruthyFlag(args["force-next"]);
  const ticket = normalizeTicket({
    id: nextTicketId(existing),
    title: args.title,
    project: args.project || path.basename(root),
    priority: args.priority || "P1",
    area: args.area || "general",
    ticket_type: ticketType,
    status: "queued",
    source: args.source || "manual",
    created_at: timestamp,
    updated_at: timestamp,
    notes: args.notes || "",
    force_next: forceNext,
    forced_at: forceNext ? timestamp : null,
    executor_family: args["executor-family"] || defaultExecutorFamilyForType(ticketType),
    execution_profile: args["execution-profile"] || defaultExecutionProfileForType(ticketType)
  });

  if (!Object.prototype.hasOwnProperty.call(PRIORITY_ORDER, ticket.priority)) {
    throw new Error("Unsupported priority: " + ticket.priority);
  }

  const tickets = forceNext
    ? applyForceNextSelection(existing.concat(ticket), ticket.id, timestamp)
    : existing.concat(ticket);
  const storedTicket = tickets.find((entry) => entry.id === ticket.id);

  writeTickets(root, tickets);
  recordEvent(root, {
    created_at: timestamp,
    type: "ticket_added",
    ticket_id: ticket.id,
    ticket_type: storedTicket.ticket_type,
    priority: storedTicket.priority,
    area: storedTicket.area,
    force_next: storedTicket.force_next,
    to_status: "queued"
  });

  if (storedTicket.force_next) {
    recordEvent(root, {
      created_at: timestamp,
      type: "ticket_force_next_set",
      ticket_id: storedTicket.id,
      ticket_type: storedTicket.ticket_type,
      to_status: "queued"
    });
  }

  syncDerivedState(root, "ticket_added");
  return storedTicket;
}

function forceNextTicket(root, ticketId) {
  initRepo(root);
  const current = findTicket(root, ticketId);
  if (current.status !== "queued") {
    throw new Error("Only queued tickets can be forced next: " + ticketId);
  }

  const timestamp = nowIso();
  const tickets = applyForceNextSelection(readTickets(root), ticketId, timestamp);
  writeTickets(root, tickets);

  recordEvent(root, {
    created_at: timestamp,
    type: "ticket_force_next_set",
    ticket_id: ticketId,
    ticket_type: current.ticket_type,
    from_status: current.status,
    to_status: "queued"
  });

  syncDerivedState(root, "ticket_force_next_set");
  return findTicket(root, ticketId);
}

function reopenTicket(root, ticketId, args = {}) {
  initRepo(root);
  const current = findTicket(root, ticketId);
  if (!["done", "blocked", "deferred", "cancelled"].includes(current.status)) {
    throw new Error("Only done, blocked, deferred, or cancelled tickets can be reopened: " + ticketId);
  }

  const reason = args.reason || null;
  const { next } = rewriteTicket(root, ticketId, (ticket) => ({
    ...ticket,
    status: "queued",
    force_next: false,
    forced_at: null,
    notes: reason ? [ticket.notes, reason].filter(Boolean).join("\n") : ticket.notes
  }));

  recordEvent(root, {
    type: "ticket_reopened",
    ticket_id: ticketId,
    ticket_type: current.ticket_type,
    from_status: current.status,
    to_status: "queued",
    note: reason,
    force_next: false
  });

  if (isTruthyFlag(args["force-next"])) {
    return forceNextTicket(root, ticketId);
  }

  syncDerivedState(root, "ticket_reopened");
  return next;
}

function findTicket(root, ticketId) {
  const ticket = readTickets(root).find((entry) => entry.id === ticketId);
  if (!ticket) {
    throw new Error(`Ticket not found: ${ticketId}`);
  }
  return ticket;
}

function rewriteTicket(root, ticketId, mutate) {
  const tickets = readTickets(root);
  const index = tickets.findIndex((ticket) => ticket.id === ticketId);
  if (index === -1) {
    throw new Error(`Ticket not found: ${ticketId}`);
  }

  const current = tickets[index];
  const next = normalizeTicket(mutate({ ...current }));
  next.updated_at = nowIso();
  tickets[index] = next;
  writeTickets(root, tickets);
  return { previous: current, next };
}

function validateManualTransition(ticket, nextStatus) {
  const allowed = MANUAL_TRANSITIONS[ticket.status] || new Set();
  if (!allowed.has(nextStatus)) {
    throw new Error(`Illegal transition: ${ticket.status} -> ${nextStatus}`);
  }
}

function eventTypeForStatus(status) {
  return {
    blocked: "ticket_blocked",
    done: "ticket_done",
    deferred: "ticket_deferred",
    cancelled: "ticket_cancelled"
  }[status];
}

function setStatus(root, ticketId, status, reason) {
  if (!STATUS_BUCKETS.includes(status)) {
    throw new Error("Unsupported status: " + status);
  }

  const current = findTicket(root, ticketId);
  validateManualTransition(current, status);
  const { next } = rewriteTicket(root, ticketId, (ticket) => ({
    ...ticket,
    status,
    force_next: false,
    forced_at: null,
    notes: reason ? [ticket.notes, reason].filter(Boolean).join("\n") : ticket.notes
  }));

  recordEvent(root, {
    type: eventTypeForStatus(status),
    ticket_id: ticketId,
    ticket_type: current.ticket_type,
    from_status: current.status,
    to_status: status,
    note: reason || null
  });

  syncDerivedState(root, "status:" + status);
  return next;
}

function listQueue(root) {
  initRepo(root);
  const snapshot = deriveSnapshot(root);
  return {
    root,
    project: path.basename(root),
    counts: snapshot.counts,
    counts_by_type: snapshot.counts_by_type,
    active_ticket: ticketSummary(snapshot.active_ticket),
    forced_next_ticket: ticketSummary(snapshot.forced_next_ticket),
    top_queued_candidate: ticketSummary(snapshot.next_ticket),
    queued_by_priority: {
      P0: snapshot.queued_by_priority.P0.map(ticketSummary),
      P1: snapshot.queued_by_priority.P1.map(ticketSummary),
      P2: snapshot.queued_by_priority.P2.map(ticketSummary)
    },
    queued_by_type: Object.fromEntries(TICKET_TYPES.map((type) => [type, snapshot.queued_by_type[type].map(ticketSummary)])),
    blocked: snapshot.blocked.map(ticketSummary),
    deferred: snapshot.deferred.map(ticketSummary),
    recent_done: snapshot.recent_done.map(ticketSummary)
  };
}

function pickNext(root) {
  initRepo(root);
  const snapshot = deriveSnapshot(root);
  if (snapshot.active_ticket) {
    return {
      root,
      active_ticket_id: snapshot.active_ticket_id,
      active_ticket: ticketSummary(snapshot.active_ticket),
      forced_next_ticket_id: snapshot.forced_next_ticket_id,
      forced_next_ticket: ticketSummary(snapshot.forced_next_ticket),
      next_ticket_id: snapshot.next_ticket_id,
      next_ticket: ticketSummary(snapshot.next_ticket),
      selection_mode: snapshot.next_ticket && snapshot.next_ticket.force_next ? "forced_next" : "priority_fifo",
      reason: "active_ticket_exists"
    };
  }

  if (!snapshot.next_ticket) {
    return {
      root,
      active_ticket_id: null,
      active_ticket: null,
      forced_next_ticket_id: null,
      forced_next_ticket: null,
      next_ticket_id: null,
      next_ticket: null,
      selection_mode: null,
      reason: "queue_empty"
    };
  }

  return {
    root,
    active_ticket_id: null,
    active_ticket: null,
    forced_next_ticket_id: snapshot.forced_next_ticket_id,
    forced_next_ticket: ticketSummary(snapshot.forced_next_ticket),
    next_ticket_id: snapshot.next_ticket_id,
    next_ticket: ticketSummary(snapshot.next_ticket),
    selection_mode: snapshot.next_ticket.force_next ? "forced_next" : "priority_fifo",
    reason: null
  };
}

function startTicket(root, ticketId) {
  initRepo(root);
  const snapshot = deriveSnapshot(root);

  if (snapshot.active_ticket) {
    return {
      root,
      started: false,
      ticket_id: ticketId,
      active_ticket_id: snapshot.active_ticket_id,
      active_ticket: ticketSummary(snapshot.active_ticket),
      next_ticket_id: snapshot.next_ticket_id,
      next_ticket: ticketSummary(snapshot.next_ticket),
      reason: "active_ticket_exists"
    };
  }

  const current = findTicket(root, ticketId);
  if (current.status !== "queued") {
    throw new Error(`Only queued tickets can be started: ${ticketId}`);
  }

  const topCandidate = snapshot.next_ticket;
  const manualOverride = Boolean(topCandidate && topCandidate.id !== ticketId);
  rewriteTicket(root, ticketId, (ticket) => ({
    ...ticket,
    status: "in_progress",
    force_next: false,
    forced_at: null
  }));

  const warning = manualOverride
    ? `Manual override: started ${ticketId} before higher-priority candidate ${topCandidate.id}`
    : null;

  recordEvent(root, {
    type: "ticket_started",
    ticket_id: ticketId,
    from_status: "queued",
    to_status: "in_progress",
    note: warning
  });

  const refreshed = syncDerivedState(root, "ticket_started");
  return {
    root,
    started: true,
    ticket_id: ticketId,
    ticket_status: "in_progress",
    active_ticket_id: ticketId,
    next_ticket_id: refreshed.state.next_ticket_id,
    manual_override: manualOverride,
    warning
  };
}

function packageMarkdown(root, ticket) {
  const stateRef = fs.existsSync(path.join(root, ".planning", "STATE.md")) ? ".planning/STATE.md" : "(no STATE.md present)";
  const contextRefs = ticket.context_refs.length ? ticket.context_refs : [stateRef];
  const acceptance = ticket.acceptance.length ? ticket.acceptance : ["No explicit acceptance criteria recorded"];
  const notes = ticket.notes || "(none)";
  return [
    "# Aftercare Context Package",
    "",
    "## Ticket",
    "",
    `- ID: ${ticket.id}`,
    `- Title: ${ticket.title}`,
    `- Priority: ${ticket.priority}`,
    `- Type: ${ticket.ticket_type}`,
    `- Area: ${ticket.area}`,
    `- Force next: ${ticket.force_next ? "yes" : "no"}`,
    `- Executor family: ${ticket.executor_family}`,
    `- Execution profile: ${ticket.execution_profile}`,
    "",
    "## Goal",
    "",
    ticket.title,
    "",
    "## Context Refs",
    "",
    ...contextRefs.map((ref) => `- ${ref}`),
    "",
    "## Acceptance",
    "",
    ...acceptance.map((item) => `- ${item}`),
    "",
    "## Notes",
    "",
    notes,
    ""
  ].join("\n");
}

function runMarkdown(runRecord) {
  const validation = runRecord.validation.length ? runRecord.validation : ["No validation recorded"];
  const filesChanged = runRecord.files_changed.length ? runRecord.files_changed : ["(none)"];
  return [
    "# Aftercare Run Result",
    "",
    "## Identity",
    "",
    `- Run ID: ${runRecord.run_id}`,
    `- Ticket ID: ${runRecord.ticket_id}`,
    `- Outcome: ${runRecord.outcome}`,
    `- Mode: ${runRecord.mode}`,
    "",
    "## Execution",
    "",
    `- Executor family: ${runRecord.executor_family}`,
    `- Execution profile: ${runRecord.execution_profile}`,
    `- Started: ${runRecord.started_at}`,
    `- Finished: ${runRecord.finished_at}`,
    "",
    "## Validation",
    "",
    ...validation.map((item) => `- ${item}`),
    "",
    "## Files",
    "",
    ...filesChanged.map((item) => `- ${item}`),
    "",
    "## Summary",
    "",
    runRecord.summary,
    "",
    "## Residual Risk",
    "",
    runRecord.residual_risk || "(none)",
    ""
  ].join("\n");
}

function summaryMarkdown(root, snapshot) {
  const nextLabel = snapshot.next_ticket ? `${snapshot.next_ticket.id} — ${snapshot.next_ticket.title} [${snapshot.next_ticket.ticket_type}]` : "(none)";
  const forcedNextLabel = snapshot.forced_next_ticket
    ? `${snapshot.forced_next_ticket.id} — ${snapshot.forced_next_ticket.title} [${snapshot.forced_next_ticket.ticket_type}]`
    : "(none)";
  return [
    "# Aftercare Summary",
    "",
    `Project: ${path.basename(root)}`,
    "",
    "## Counts",
    "",
    ...STATUS_BUCKETS.map((status) => `- ${status}: ${snapshot.counts[status]}`),
    "",
    "## Counts By Type",
    "",
    ...TICKET_TYPES.map((type) => `- ${type}: ${snapshot.counts_by_type[type]}`),
    "",
    "## Active Ticket",
    "",
    `- ${ticketLabel(snapshot.active_ticket)}`,
    "",
    "## Completed",
    "",
    ...(snapshot.recent_done.length ? snapshot.recent_done.map((ticket) => `- ${ticket.id} — ${ticket.title}`) : ["- (none)"]),
    "",
    "## Blocked",
    "",
    ...(snapshot.blocked.length ? snapshot.blocked.map((ticket) => `- ${ticket.id} — ${ticket.title}`) : ["- (none)"]),
    "",
    "## Deferred",
    "",
    ...(snapshot.deferred.length ? snapshot.deferred.map((ticket) => `- ${ticket.id} — ${ticket.title}`) : ["- (none)"]),
    "",
    "## Next Ticket",
    "",
    `- ${nextLabel}`,
    "",
    "## Forced Next",
    "",
    `- ${forcedNextLabel}`,
    ""
  ].join("\n");
}

function executeNext(root, args) {
  initRepo(root);
  const pick = pickNext(root);
  if (pick.reason === "queue_empty") {
    return { root, outcome: "noop", reason: "queue_empty" };
  }
  if (pick.reason === "active_ticket_exists") {
    return {
      root,
      outcome: "noop",
      reason: "active_ticket_exists",
      active_ticket_id: pick.active_ticket_id,
      next_ticket_id: pick.next_ticket_id
    };
  }

  const runId = nextRunId(root);
  const startedAt = nowIso();
  const startResult = startTicket(root, pick.next_ticket_id);
  const packageFile = path.join(aftercareDir(root), "packages", `${pick.next_ticket_id}-context.md`);
  const simulate = typeof args.simulate === "string" ? args.simulate : "done";
  const finalOutcome = simulate === "blocked" ? "blocked" : "done";

  const { next: claimedTicket } = rewriteTicket(root, pick.next_ticket_id, (ticket) => ({
    ...ticket,
    attempt_count: (ticket.attempt_count || 0) + 1,
    last_run_id: runId
  }));

  writeText(packageFile, packageMarkdown(root, claimedTicket));
  recordEvent(root, {
    created_at: startedAt,
    type: "run_started",
    run_id: runId,
    ticket_id: pick.next_ticket_id,
    mode: "simulated"
  });

  const finishedAt = nowIso();
  const runRecord = {
    run_id: runId,
    ticket_id: pick.next_ticket_id,
    started_at: startedAt,
    finished_at: finishedAt,
    executor_family: claimedTicket.executor_family,
    execution_profile: claimedTicket.execution_profile,
    outcome: finalOutcome,
    mode: "simulated",
    files_changed: [],
    validation:
      finalOutcome === "done"
        ? ["Simulated execution completed"]
        : ["Simulated blocker raised"],
    summary:
      args.summary ||
      (finalOutcome === "done"
        ? `Ticket ${pick.next_ticket_id} completed in simulated mode`
        : `Ticket ${pick.next_ticket_id} blocked in simulated mode`),
    residual_risk:
      finalOutcome === "done"
        ? "Real adapter execution is not implemented yet"
        : args.reason || "Needs human decision before continuing"
  };

  const runJsonFile = path.join(aftercareDir(root), "runs", `${runId}.json`);
  const runReportFile = path.join(aftercareDir(root), "runs", `${runId}.md`);
  writeJson(runJsonFile, runRecord);
  writeText(runReportFile, runMarkdown(runRecord));

  const updated = setStatus(root, pick.next_ticket_id, finalOutcome, args.reason);
  recordEvent(root, {
    created_at: finishedAt,
    type: "run_finished",
    run_id: runId,
    ticket_id: pick.next_ticket_id,
    outcome: finalOutcome
  });

  const refreshed = syncDerivedState(root, "run_finished");
  return {
    root,
    run_id: runId,
    ticket_id: pick.next_ticket_id,
    outcome: finalOutcome,
    mode: "simulated",
    package_file: packageFile,
    run_json_file: runJsonFile,
    run_report_file: runReportFile,
    next_ticket_id: refreshed.state.next_ticket_id,
    ticket_status: updated.status,
    started: startResult.started
  };
}

function runLoop(root, args) {
  initRepo(root);
  const maxRuns = Number.parseInt(args["max-runs"] || "10", 10);
  if (!Number.isFinite(maxRuns) || maxRuns <= 0) {
    throw new Error("max-runs must be a positive integer");
  }

  const results = [];
  for (let i = 0; i < maxRuns; i += 1) {
    const result = executeNext(root, args);
    if (result.outcome === "noop") {
      break;
    }
    results.push(result);
    if (result.outcome === "blocked") {
      break;
    }
  }

  const snapshot = deriveSnapshot(root);
  return {
    root,
    completed_runs: results.length,
    blocked_runs: results.filter((result) => result.outcome === "blocked").length,
    remaining_queued: snapshot.counts.queued,
    results
  };
}

function summaryView(root) {
  initRepo(root);
  const snapshot = deriveSnapshot(root);
  return {
    root,
    project: path.basename(root),
    counts: snapshot.counts,
    counts_by_type: snapshot.counts_by_type,
    active_ticket_id: snapshot.active_ticket_id,
    active_ticket: ticketSummary(snapshot.active_ticket),
    forced_next_ticket_id: snapshot.forced_next_ticket_id,
    forced_next_ticket: ticketSummary(snapshot.forced_next_ticket),
    next_ticket_id: snapshot.next_ticket_id,
    next_ticket: ticketSummary(snapshot.next_ticket),
    blocked_ids: snapshot.blocked.map((ticket) => ticket.id),
    deferred_ids: snapshot.deferred.map((ticket) => ticket.id),
    recent_done_ids: snapshot.recent_done.map((ticket) => ticket.id)
  };
}

function syncProject(root, args) {
  initRepo(root);
  const snapshot = deriveSnapshot(root);
  const reportText = summaryMarkdown(root, snapshot);
  const reportFile = path.join(aftercareDir(root), "reports", "latest-summary.md");
  const outputFile = path.resolve(root, args.output || path.join(".planning", "AFTERCARE-SUMMARY.md"));
  writeText(reportFile, `${reportText}\n`);
  writeText(outputFile, `${reportText}\n`);
  recordEvent(root, {
    type: "summary_written",
    report_file: reportFile,
    output_file: outputFile
  });

  return {
    root,
    report_file: reportFile,
    output_file: outputFile,
    counts: snapshot.counts,
    next_ticket_id: snapshot.next_ticket_id
  };
}

function helpView() {
  return {
    runtime: "aftercare-tools",
    command_groups: {
      lifecycle: ["init-repo", "add-ticket", "list", "show", "pick-next", "start", "force-next", "reopen"],
      status: ["block", "done", "defer", "cancel"],
      execution: ["run-next", "run-loop"],
      reporting: ["summary", "sync-project", "help"]
    },
    simple_flow: ["init-repo", "add-ticket", "run-loop", "reopen", "sync-project"],
    manual_flow: ["list", "pick-next", "start", "done|block|defer|cancel", "force-next"],
    ticket_types: TICKET_TYPES,
    priority_order: Object.keys(PRIORITY_ORDER),
    selection_rule: ["force_next", "P0", "P1", "P2", "fifo"],
    explicit_skills: [
      "aftercare",
      "ac-help",
      "ac-init",
      "ac-add",
      "ac-list",
      "ac-show",
      "ac-pick-next",
      "ac-start",
      "ac-force-next",
      "ac-reopen",
      "ac-block",
      "ac-done",
      "ac-defer",
      "ac-cancel",
      "ac-run-next",
      "ac-run-loop",
      "ac-summary",
      "ac-sync"
    ]
  };
}

function printJson(value) {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

function main() {
  const rawCommand = process.argv[2];
  const command = rawCommand;
  const args = parseArgs(process.argv.slice(3));

  try {
    if (!rawCommand || rawCommand === "--help" || rawCommand === "-h") {
      usage();
      process.exit(rawCommand ? 0 : 1);
    }

    if (command === "init-repo") {
      const root = resolveRoot(args._[0]);
      printJson(initRepo(root));
      return;
    }

    if (command === "add-ticket") {
      const root = resolveRoot(args.root || ".");
      printJson(addTicket(root, args));
      return;
    }

    if (command === "list") {
      const root = resolveRoot(args._[0]);
      printJson(listQueue(root));
      return;
    }

    if (command === "show") {
      const ticketId = args._[0];
      const root = resolveRoot(args._[1]);
      if (!ticketId) {
        throw new Error("Missing required ticket id");
      }
      printJson(findTicket(root, ticketId));
      return;
    }

    if (command === "start") {
      const ticketId = args._[0];
      const root = resolveRoot(args._[1]);
      if (!ticketId) {
        throw new Error("Missing required ticket id");
      }
      printJson(startTicket(root, ticketId));
      return;
    }

    if (command === "force-next") {
      const ticketId = args._[0];
      const root = resolveRoot(args._[1]);
      if (!ticketId) {
        throw new Error("Missing required ticket id");
      }
      printJson(forceNextTicket(root, ticketId));
      return;
    }

    if (command === "reopen") {
      const ticketId = args._[0];
      const root = resolveRoot(args._[1]);
      if (!ticketId) {
        throw new Error("Missing required ticket id");
      }
      printJson(reopenTicket(root, ticketId, args));
      return;
    }

    if (["block", "done", "defer", "cancel"].includes(command)) {
      const ticketId = args._[0];
      const root = resolveRoot(args._[1]);
      if (!ticketId) {
        throw new Error("Missing required ticket id");
      }
      const statusMap = {
        block: "blocked",
        done: "done",
        defer: "deferred",
        cancel: "cancelled"
      };
      printJson(setStatus(root, ticketId, statusMap[command], args.reason));
      return;
    }

    if (command === "pick-next") {
      const root = resolveRoot(args._[0]);
      printJson(pickNext(root));
      return;
    }

    if (command === "run-next") {
      const root = resolveRoot(args._[0]);
      printJson(executeNext(root, args));
      return;
    }

    if (command === "run-loop") {
      const root = resolveRoot(args._[0]);
      printJson(runLoop(root, args));
      return;
    }

    if (command === "summary") {
      const root = resolveRoot(args._[0]);
      printJson(summaryView(root));
      return;
    }

    if (command === "sync-project") {
      const root = resolveRoot(args._[0]);
      printJson(syncProject(root, args));
      return;
    }

    if (command === "help") {
      printJson(helpView());
      return;
    }

    usage();
    process.exit(1);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

main();
