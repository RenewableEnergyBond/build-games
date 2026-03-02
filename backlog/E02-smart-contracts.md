# E02 — Smart Contracts (Core)

## Goal
Implement, test, and deploy the three core contracts on Avalanche C-Chain
that provide document anchoring, lifecycle events, and role-based access control.

> Refer to `docs/domain.md` for entity definitions and `docs/architecture.md` for contract design.

## User Stories

### E02-01 · RoleManager contract
**As an** Issuer
**I want** an on-chain role registry using AccessControl
**So that** only authorised actors can write anchors and events.

**Acceptance criteria**
- [x] Roles: `ISSUER_ROLE`, `OPERATOR_ROLE`, `VIEWER_ROLE`
- [x] Role grant/revoke emits auditable events
- [x] Default admin role assigned to deployer
- [x] 100% test coverage on role transitions

---

### E02-02 · DocumentAnchor contract
**As an** Operator
**I want** to anchor a document hash on-chain with a metadata URI
**So that** the integrity of any published document can be verified later.

**Acceptance criteria**
- [x] `anchorDocument(bytes32 projectId, bytes32 docHash, string metadataURI)` callable by `ISSUER_ROLE` or `OPERATOR_ROLE`
- [x] Emits `DocumentAnchored(bytes32 indexed projectId, bytes32 docHash, string metadataURI, address actor, uint256 timestamp)`
- [x] Duplicate hash for same project is rejected
- [x] View function: `getAnchor(bytes32 projectId, bytes32 docHash)` returns metadata + timestamp

---

### E02-03 · LifecycleEventLog contract
**As an** Issuer
**I want** to record typed lifecycle events on-chain
**So that** the full project timeline is auditable.

**Acceptance criteria**
- [x] Event types as enum: `ISSUANCE_COMPLETED`, `PACKAGE_ANCHORED`, `REPORT_PUBLISHED`, `COUPON_SCHEDULED`, `PAYMENT_CONFIRMED`, `MATURITY_REACHED`
- [x] `recordEvent(bytes32 projectId, EventType, bytes32 docHash, string details)` restricted by role
- [x] Emits `EventRecorded(bytes32 indexed projectId, EventType, bytes32 docHash, address actor, uint256 timestamp)`
- [x] View function: `getEventCount(bytes32 projectId)` returns total events for a project

---

### E02-04 · Issuance package support
**As an** Issuer
**I want** to anchor a group of document hashes as an issuance closing proof
**So that** the issuance is permanently verifiable without on-chain financial data.

**Acceptance criteria**
- [x] `anchorIssuancePackage(bytes32 projectId, bytes32[] docHashes, string issuanceRef)` restricted to `ISSUER_ROLE`
- [x] Emits `IssuancePackageAnchored(...)` and records a `PACKAGE_ANCHORED` lifecycle event
- [x] View function returns all doc hashes in a package

---

### E02-05 · Deploy scripts & verification
**As a** developer
**I want** reproducible deploy scripts for Fuji and Mainnet
**So that** deployments are predictable and contracts are verified on Snowtrace.

**Acceptance criteria**
- [x] `forge script` deploys all contracts in correct order
- [x] Constructor args and deployed addresses logged to `packages/shared/deployments/`
- [ ] Contracts verified on Snowtrace after deploy (pending first Fuji deployment)
