# E07 — Lifecycle Events (Bond Timeline)

## Goal
Display a chronological, auditable timeline of all events recorded on-chain for a bond token,
giving stakeholders full visibility into the bond's lifecycle.

## User Stories

### E07-01 · Record a lifecycle event
**As an** Issuer
**I want** to record a typed event on-chain for my bond token
**So that** the action is permanently logged in the audit trail.

**Acceptance criteria**
- [ ] Form: select event type (enum), optional linked document hash, optional details text
- [ ] Event types: `COUPON_SCHEDULED`, `PAYMENT_CONFIRMED`, `MATURITY_REACHED`
- [ ] Note: `ISSUANCE_COMPLETED` and `REPORT_PUBLISHED` are recorded automatically by other flows
- [ ] Transaction submitted via viem and confirmed before the event appears in the timeline

---

### E07-02 · Event timeline UI
**As a** public user
**I want** to see a chronological timeline of all lifecycle events for a bond
**So that** I understand the full history at a glance.

**Acceptance criteria**
- [ ] Vertical timeline component with event type icon, date, actor, and description
- [ ] Events loaded from the Envio indexer (not direct RPC)
- [ ] Linked report hashes are clickable → opens report detail / verification
- [ ] Pagination or infinite scroll for bonds with many events
- [ ] Publicly accessible (no auth required)

---

### E07-03 · Event detail view
**As a** public user
**I want** to click on a timeline event and see full details
**So that** I can audit the exact on-chain record.

**Acceptance criteria**
- [ ] Modal or panel: event type, timestamp, actor address, tx hash, block number
- [ ] If a document hash is referenced, show report name + verify link
- [ ] Link to block explorer (Snowtrace) for the transaction

---

### E07-04 · Indexer setup (Envio)
**As a** developer
**I want** an Envio indexer processing all contract events
**So that** the frontend can query data efficiently without direct RPC calls.

**Acceptance criteria**
- [ ] Envio config indexing: BondFactory, BondToken (all instances), ReportingAnchor, LifecycleEventLog
- [ ] GraphQL API exposing events by token address, paginated, ordered by timestamp
- [ ] Bond token registry queryable (list all deployed bonds)
- [ ] Indexer deployed and tracking Fuji testnet
