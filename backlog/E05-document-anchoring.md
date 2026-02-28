# E05 — Document Anchoring & Verification

## Goal
Allow authorised actors to upload documents, anchor their hash on-chain,
and let any stakeholder verify document integrity at any time.

## User Stories

### E05-01 · Document upload
**As an** Operator
**I want** to upload a PDF or file to a project
**So that** it is stored securely and ready for anchoring.

**Acceptance criteria**
- [ ] File picker with drag-and-drop support
- [ ] File uploaded to Cloudflare R2 via signed upload URL
- [ ] File metadata (name, type, size) saved in Supabase
- [ ] Max file size enforced (configurable, default 50 MB)

---

### E05-02 · Client-side hash computation
**As a** developer
**I want** the `keccak256` hash computed in the browser before anchoring
**So that** the raw file never needs to transit through a backend for hashing.

**Acceptance criteria**
- [ ] Hash computed using `viem/keccak256` on the file's `ArrayBuffer`
- [ ] Progress indicator for large files
- [ ] Hash displayed to the user before on-chain submission

---

### E05-03 · On-chain anchoring transaction
**As an** Operator
**I want** to submit the document hash + metadata URI on-chain
**So that** the document integrity is permanently recorded.

**Acceptance criteria**
- [ ] Transaction sent via `@wagmi/vue` `useWriteContract`
- [ ] Metadata URI points to Pinata IPFS CID (name, type, project reference)
- [ ] UI shows tx status: pending → confirmed → anchored
- [ ] On confirmation, Supabase record updated with anchor tx hash and timestamp

---

### E05-04 · Document verification flow
**As a** Viewer
**I want** to verify that a downloaded document matches its on-chain anchor
**So that** I have tamper-evidence proof.

**Acceptance criteria**
- [ ] "Verify" button on the documents list
- [ ] Downloads file → computes `keccak256` client-side → reads on-chain anchor
- [ ] Displays ✅ "Integrity verified" or ⚠️ "Hash mismatch"
- [ ] Shows anchor details: tx hash, block number, timestamp, actor address

---

### E05-05 · Metadata on IPFS
**As a** developer
**I want** document metadata pinned to IPFS via Pinata
**So that** the metadata pointer is content-addressed and persistent.

**Acceptance criteria**
- [ ] JSON metadata: `{ name, type, projectId, anchorDate }`
- [ ] Pinned to Pinata on upload → CID returned
- [ ] CID stored as `metadataURI` in the on-chain anchor
