# E07 — Lifecycle Event Log (Audit Trail)

## Goal
Display a chronological, auditable timeline of all events recorded on-chain for a project,
giving stakeholders full visibility into the bond's lifecycle.

## User Stories

### E07-01 · Record a lifecycle event
**As an** Issuer or Operator
**I want** to record a typed event on-chain for a project
**So that** the action is permanently logged in the audit trail.

**Acceptance criteria**
- [ ] Form: select event type (enum), optional linked document, optional details
- [ ] Role restriction enforced: Issuer for issuance events, Operator for operational events
- [ ] Transaction submitted and confirmed before the event appears in the timeline

---

### E07-02 · Event timeline UI
**As a** Viewer
**I want** to see a chronological timeline of all lifecycle events for a project
**So that** I understand the full history at a glance.

**Acceptance criteria**
- [ ] Vertical timeline component with event type icon, date, actor, and description
- [ ] Events loaded from the Envio indexer (not direct RPC)
- [ ] Linked documents are clickable → opens document detail / verification
- [ ] Pagination or infinite scroll for projects with many events

---

### E07-03 · Event detail view
**As a** Viewer
**I want** to click on a timeline event and see full details
**So that** I can audit the exact on-chain record.

**Acceptance criteria**
- [ ] Modal or panel: event type, timestamp, actor address, tx hash, block number
- [ ] If a document hash is referenced, show document name + verify link
- [ ] Link to block explorer (Snowtrace) for the transaction

---

### E07-04 · Indexer setup (Envio)
**As a** developer
**I want** an Envio indexer processing `EventRecorded` and `DocumentAnchored` events
**So that** the frontend can query the timeline efficiently without RPC calls.

**Acceptance criteria**
- [ ] Envio config indexing all three contracts
- [ ] GraphQL API exposing events by project, paginated, ordered by timestamp
- [ ] Indexer deployed and tracking Fuji testnet
