<purpose>
Drain the Aftercare queue with repeated `run-next` execution until a stop condition is met.
</purpose>

<required_reading>
Read:
- workflows/run-next.md
- references/queue-principles.md
</required_reading>

<process>

## 1. Initialize

Set:

- current iteration count
- max runs for this session
- stop conditions

## 2. Loop

Repeat:

1. choose next ticket
2. execute it
3. update state
4. summarize the result

## 3. Stop On

- queue empty
- blocked ticket requiring human input
- explicit operator stop
- configured run limit reached

## 4. Final Summary

Return:

- completed tickets
- blocked tickets
- remaining queue size
</process>
