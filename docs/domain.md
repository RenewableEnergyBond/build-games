# Rebond — Domain Model

## Overview

Rebond is a **transparency layer for renewable energy bond financing**.
It enables licensed investment firms to anchor key documents and record lifecycle events
on Avalanche C-Chain, producing a tamper-evident audit trail for professional stakeholders.

> Primary issuance, KYC/KYB, and the legal investor registry remain with the **licensed MiFID intermediary**.
> The on-chain layer adds auditability — it does not replace regulated processes.

---

## Core Entities

### Project (SPV)
A renewable energy project (solar farm, wind park, etc.) structured as a Special Purpose Vehicle.
- Has a name, technology type, location, and lifecycle stage
- Groups all associated documents and events
- Visible to invited stakeholders based on their role

**`projectId` derivation**: the unique on-chain identifier is a `bytes32` computed client-side
at project creation time:

```solidity
bytes32 projectId = keccak256(abi.encode(supabaseProjectUUID));
```

where `supabaseProjectUUID` is the UUID assigned by the database at the moment the project row
is created. This ties every on-chain record unambiguously to its off-chain entry without
exposing any metadata on-chain. Both the UUID and the derived `projectId` are stored in Supabase.

**Lifecycle states**

| State | Description | Triggered by |
|---|---|---|
| `DRAFT` | Project created; issuance not yet started | Project creation |
| `ISSUANCE` | Bond issuance underway by the licensed firm | `ISSUANCE_COMPLETED` event |
| `ACTIVE` | Issuance closed; bond is live; coupons and reports expected | `PACKAGE_ANCHORED` event |
| `MATURED` | Bond has reached its maturity date | `MATURITY_REACHED` event |

The current state is derived from the latest relevant lifecycle event read via the Envio
indexer — it is never stored explicitly on-chain.

### Document
A file (PDF, report, term sheet…) published in the context of a project.
- The **file itself** is stored privately (Cloudflare R2)
- A `keccak256` hash is anchored on-chain as an integrity proof
- A metadata pointer (IPFS CID) references the document context off-chain

### Document Anchor
The on-chain record of a document's integrity.
- Fields: `docHash`, `metadataURI`, `actor`, `timestamp`
- Immutable once written — provides tamper-evidence

### Issuance Package
A special anchor grouping the closing documents of a bond issuance:
final term sheet, subscription memorandum, closing memo.
- Acts as a **closing proof** — verifiable record that issuance occurred
- Does not encode financial terms or investor data on-chain
- Anchored via `anchorIssuancePackage(projectId, docHashes[], issuanceRef)` — `ISSUER_ROLE` only
- Automatically records a `PACKAGE_ANCHORED` lifecycle event
- One package per project (duplicate anchoring is rejected)

### Lifecycle Event
A typed event recorded on-chain to mark a project milestone.

| Event Type | Description |
|---|---|
| `ISSUANCE_COMPLETED` | Bond issuance finalized by the licensed firm |
| `PACKAGE_ANCHORED` | Issuance package closing proof recorded |
| `REPORT_PUBLISHED` | Investor / ESG report published and anchored |
| `COUPON_SCHEDULED` | Coupon payment date recorded |
| `PAYMENT_CONFIRMED` | Coupon or redemption payment confirmed |
| `MATURITY_REACHED` | Bond reached its maturity date |

Each event references: `eventType`, `projectId`, `docHash` (optional — `bytes32(0)` if none), `details` (free-text), `actor`, `timestamp`.

---

## Roles

| Role | Capabilities |
|---|---|
| **Issuer** | Create projects, anchor documents, record lifecycle events |
| **Operator** | Publish reports, record operational events (coupons, payments) |
| **Viewer** | Read-only access to project page, documents, and event timeline |

Role assignment is controlled on-chain (`AccessControl`) and mirrored in Supabase RLS
for efficient, authenticated read access.

---

## Key Workflows

### 1. Document Publishing
1. Operator uploads file → stored in Cloudflare R2
2. Client computes `keccak256` hash locally
3. Hash + metadata URI anchored on-chain via `DocumentAnchor`
4. Document becomes visible to authorized Viewers

### 2. Issuance Package Anchoring
1. Licensed firm completes issuance off-chain
2. Issuer groups closing documents → calls `anchorIssuancePackage` with all doc hashes + reference
3. A `PACKAGE_ANCHORED` lifecycle event is automatically recorded on-chain
4. `IssuancePackageAnchored` + `EventRecorded` events emitted
5. Closing proof is permanently verifiable by any stakeholder via `getIssuancePackage`

### 3. Document Verification
1. Viewer downloads a document
2. Client recomputes `keccak256` hash locally
3. Hash is compared against the on-chain anchor
4. UI displays ✅ match or ⚠️ mismatch

### 4. Report Publishing (ESG / Performance)
1. Operator fills report form → data saved in Supabase
2. Report PDF generated → hash anchored on-chain
3. `REPORT_PUBLISHED` event recorded
4. Dashboard updated for all authorized Viewers

---

## Compliance Boundaries

| In scope (Rebond) | Out of scope (MiFID intermediary) |
|---|---|
| Document integrity proofs | KYC / KYB |
| Lifecycle audit trail | Legal investor registry |
| Role-based access to project data | Bond subscription and settlement |
| ESG reporting transparency | Regulated advice or placement |
