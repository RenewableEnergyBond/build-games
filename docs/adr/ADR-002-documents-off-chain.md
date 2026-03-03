# ADR-002 — Sensitive Documents Stored Off-Chain (Hash-Only On-Chain)

**Date**: 2026-02-28
**Status**: Accepted

---

## Context

The platform handles professional financial documents: term sheets, due diligence summaries,
subscription memoranda, and investor reports. Storing these documents on a public blockchain would:

1. Expose confidential, potentially regulated content to any network participant
2. Violate GDPR and MiFID confidentiality obligations (documents may contain personal data and
   non-public financial information)
3. Make document redaction or correction impossible post-publication (immutable ledger)
4. Impose prohibitive gas costs for large PDF files

At the same time, the platform must provide **tamper-evidence** — stakeholders must be able to
verify independently that a document has not been altered since its original publication.

## Decision

**Only the `keccak256` hash of a document is stored on-chain.**

The document lifecycle is:

1. File stored privately in **Cloudflare R2** (access-controlled via signed URLs)
2. `keccak256` hash computed **client-side in the browser** using `viem/keccak256` on the file's
   `ArrayBuffer` — the raw file never transits through a backend for hashing purposes
3. Hash + metadata URI anchored on-chain via `ReportingAnchor.sol`
4. Metadata (name, type, project reference, anchor date) pinned to **IPFS via Pinata** —
   content-addressed and persistent; the CID is stored as `metadataURI` in the on-chain anchor

This provides tamper-evidence: anyone holding the original file can recompute the hash client-side
and compare it against the immutable on-chain record without any trusted intermediary.

## Consequences

- **Tamper-evidence without confidentiality breach** — the chain proves integrity, not content
- **Compliance-safe** — documents remain under access control; regulatory confidentiality is
  preserved throughout the document lifecycle
- **Right-to-rectification handling** — if a document must be corrected or superseded, a new
  anchor is published with a reference to the correction; the original anchor remains immutable,
  producing a verifiable audit trail of the correction itself
- **Client-side hashing is required** — the frontend must implement `keccak256` computation
  via `viem` with a progress indicator for large files (see E05-02)
- **Hash mismatch is detectable** by any Viewer who holds the original file, via the document
  verification flow (see `docs/domain.md` — Document Verification workflow)
