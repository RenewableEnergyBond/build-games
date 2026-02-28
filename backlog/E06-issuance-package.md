# E06 — Issuance Package Anchoring (Closing Proof)

## Goal
Allow an Issuer to group closing documents into a verifiable issuance package,
producing a tamper-evident record that the bond issuance occurred.

## User Stories

### E06-01 · Package composition
**As an** Issuer
**I want** to select previously anchored documents and group them as an issuance package
**So that** the closing proof references all relevant final documents.

**Acceptance criteria**
- [ ] UI to select multiple anchored documents from the project
- [ ] Add an issuance reference (internal ID, optional ISIN)
- [ ] Preview showing selected documents + their hashes before submission

---

### E06-02 · On-chain package anchoring
**As an** Issuer
**I want** the package anchored on-chain in a single transaction
**So that** the closing proof is atomic and verifiable.

**Acceptance criteria**
- [ ] Calls `anchorIssuancePackage(projectId, docHashes[], issuanceRef)`
- [ ] Emits `IssuancePackageAnchored` event
- [ ] Automatically records a `PACKAGE_ANCHORED` lifecycle event
- [ ] UI shows tx confirmation + package summary

---

### E06-03 · Package verification view
**As a** Viewer
**I want** to see the issuance package details and verify each document
**So that** I can independently confirm the closing proof.

**Acceptance criteria**
- [ ] Dedicated package detail view on the project page
- [ ] Lists all documents in the package with individual verify buttons
- [ ] Shows issuance reference, anchor timestamp, and actor
- [ ] Overall status: ✅ all documents verified / ⚠️ issues detected
