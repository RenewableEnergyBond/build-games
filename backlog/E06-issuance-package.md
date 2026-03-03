# E06 — Reporting & Document Anchoring

## Goal
Allow issuers to upload reports and project finance documents, anchor their hash on-chain
for integrity verification, and make them publicly accessible.

## User Stories

### E06-01 · Report upload & hash computation
**As an** Issuer
**I want** to upload a report document and compute its integrity hash
**So that** the report is stored securely and ready for on-chain anchoring.

**Acceptance criteria**
- [ ] File picker with drag-and-drop support (PDF, structured data)
- [ ] File uploaded to Cloudflare R2 via signed upload URL
- [ ] `keccak256` hash computed client-side via `viem` on the file's `ArrayBuffer`
- [ ] Hash displayed to the issuer before on-chain submission
- [ ] File metadata (name, type, size, reporting period) stored alongside the file in R2

---

### E06-02 · On-chain report anchoring
**As an** Issuer
**I want** to anchor the report hash on-chain linked to my bond token
**So that** the report's integrity is permanently verifiable.

**Acceptance criteria**
- [ ] Transaction: `ReportingAnchor.anchorReport(tokenAddress, docHash, metadataURI)` via viem
- [ ] Metadata URI points to Pinata IPFS CID (name, type, token reference, period)
- [ ] UI shows tx status: pending → confirmed → anchored
- [ ] `REPORT_PUBLISHED` lifecycle event recorded automatically
- [ ] On confirmation, anchor tx hash and timestamp displayed in the report list

---

### E06-03 · Report verification flow
**As a** public user
**I want** to verify that a downloaded report matches its on-chain anchor
**So that** I have tamper-evidence proof.

**Acceptance criteria**
- [ ] "Verify" button on the report list
- [ ] Downloads file → computes `keccak256` client-side → reads on-chain anchor
- [ ] Displays ✅ "Integrity verified" or ⚠️ "Hash mismatch"
- [ ] Shows anchor details: tx hash, block number, timestamp, actor address

---

### E06-04 · Report list view
**As an** Issuer or public user
**I want** to see all published reports for a bond token
**So that** I can browse and verify them.

**Acceptance criteria**
- [ ] Table/list: report name, type, reporting period, anchor date, status
- [ ] Download button (fetches from R2 — signed URL for authenticated, public for anchored reports)
- [ ] Verify button (triggers client-side hash check)
- [ ] Publicly accessible for any bond token (no auth required for on-chain data)

---

### E06-05 · IPFS metadata pinning
**As a** developer
**I want** report metadata pinned to IPFS via Pinata
**So that** the metadata pointer is content-addressed and persistent.

**Acceptance criteria**
- [ ] JSON metadata: `{ name, type, tokenAddress, reportingPeriod, anchorDate }`
- [ ] Pinned to Pinata on upload → CID returned
- [ ] CID stored as `metadataURI` in the on-chain anchor
