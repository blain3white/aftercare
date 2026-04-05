<purpose>
Display the Aftercare command reference. Output only the command reference.
</purpose>

<reference>
# Aftercare Command Reference

**Aftercare** handles post-build issue queues, repair loops, and stabilization.

## Default Flow

```text
$aftercare add -> $aftercare run-loop -> $aftercare reopen <id> (only if acceptance fails) -> $aftercare sync-project
```

## Manual Flow

```text
$aftercare list -> $aftercare pick-next -> $aftercare start <id> -> status transition
```

## Commands

**`$aftercare add`**
Create a new ticket and append it to the queue.

**`$aftercare list`**
Show queue state grouped by priority and status.

**`$aftercare show <id>`**
Display one ticket in full detail.

**`$aftercare pick-next`**
Recommend the next queued ticket without claiming it.

**`$aftercare start <id>`**
Explicitly move a queued ticket into `in_progress`.

**`$aftercare force-next <id>`**
Make one queued ticket become the next item without interrupting the active ticket.

**`$aftercare reopen <id>`**
Return a completed or otherwise closed ticket back to `queued` for another repair pass.

**`$aftercare run-next`**
Transitional helper that internally claims the next ticket, simulates work, and records a result.

**`$aftercare run-loop`**
Repeat `run-next` until the queue is empty, blocked, or the run limit is reached.

**`$aftercare help`**
Show the command surface and minimal operating paths.

**`$aftercare block <id>`**
Mark a ticket as blocked with a reason.

**`$aftercare done <id>`**
Manually complete a ticket.

**`$aftercare defer <id>`**
Move a ticket out of active rotation temporarily.

**`$aftercare cancel <id>`**
Close a ticket without execution.

**`$aftercare sync-project`**
Summarize important repair results back into the main project memory.

**`$aftercare summary`**
Produce an operator-facing digest of the latest runs.
</reference>
