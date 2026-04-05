# Requirements: Aftercare

**Defined:** 2026-04-04
**Core Value:** Keep the main build flow clean while making post-build repair work fast, structured, and trustworthy

## v1 Requirements

### Foundation

- [x] **FND-01**: Repository exposes a workflow-first structure with `workflows`, `references`, `templates`, `bin`, and planning docs
- [x] **FND-02**: Project defines a clear `.aftercare/` file protocol for runtime truth
- [x] **FND-03**: Project documents the difference between build flow and aftercare flow

### Queue

- [x] **QUE-01**: Operator can record a ticket with priority and area
- [x] **QUE-02**: Runtime state can list queue counts by status
- [x] **QUE-03**: Runtime can select the next queued ticket using priority plus FIFO
- [x] **QUE-04**: Ticket state machine supports queued, in progress, blocked, done, deferred, and cancelled

### Execution

- [ ] **EXE-01**: System can prepare a minimal context package for one ticket
- [ ] **EXE-02**: System records a run result for each execution attempt
- [ ] **EXE-03**: System can summarize current queue state without replaying chat history

### Integrations

- [ ] **INT-01**: Architecture supports roadmap-driven downstream workflows
- [ ] **INT-02**: Architecture supports spec-driven downstream workflows
- [ ] **INT-03**: Architecture supports pipeline-driven downstream workflows
- [ ] **INT-04**: Architecture supports repo-local custom downstream workflows
- [ ] **INT-05**: System can sync durable aftercare outcomes back to main project memory

## v2 Requirements

### Automation

- **AUT-01**: System can batch-import tickets from QA runs or review outputs
- **AUT-02**: System can express ticket dependencies
- **AUT-03**: System can run bounded daemon-style loops

### Multi-Project

- **MUL-01**: One operator can inspect multiple project queues from a shared view
- **MUL-02**: Ticket results can aggregate into a multi-project summary

## Out of Scope

| Feature | Reason |
|---------|--------|
| Replace a project's main planning and phase execution system | Aftercare is intentionally downstream of the main build flow |
| Full plugin marketplace in v1 | Adapter contracts come first, ecosystem packaging later |
| Always-on background daemon by default | Too much operational complexity for the first milestone |
| Global queue controller across all repos | Premature until the single-project model proves stable |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| FND-01 | Phase 1 | Complete |
| FND-02 | Phase 1 | Complete |
| FND-03 | Phase 1 | Complete |
| QUE-01 | Phase 2 | Complete |
| QUE-02 | Phase 2 | Complete |
| QUE-03 | Phase 2 | Complete |
| QUE-04 | Phase 2 | Complete |
| EXE-01 | Phase 3 | Pending |
| EXE-02 | Phase 3 | Pending |
| EXE-03 | Phase 4 | Pending |
| INT-01 | Phase 3 | Pending |
| INT-02 | Phase 3 | Pending |
| INT-03 | Phase 3 | Pending |
| INT-04 | Phase 3 | Pending |
| INT-05 | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 15 total
- Mapped to phases: 15
- Unmapped: 0

---
*Requirements defined: 2026-04-04*
*Last updated: 2026-04-04 after Phase 02 completion*
