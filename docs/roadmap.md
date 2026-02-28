# Rebond — Post-MVP Roadmap

This document outlines the planned evolution of the platform beyond the MVP scope.
None of these items are required for the Avalanche Build Games Stage 2 delivery.
Prioritisation is subject to regulatory review and partnership agreements with the
licensed MiFID intermediary.

---

## 1. Dedicated Avalanche L1

**Motivation**: As Rebond scales to multiple issuers and live bond portfolios, enterprise-grade
requirements emerge that a shared public network cannot fully satisfy:

- **Network-level permissioning** — restrict the validator set to known, regulated entities
- **Higher throughput** — support high-frequency coupon and reporting events across many
  concurrent bonds without competing with unrelated traffic
- **Custom fee structures** — predictable, stable transaction costs suitable for institutional
  budget planning
- **SLA guarantees** — uptime commitments not achievable on a shared public network

**Approach**: Deploy a dedicated Avalanche L1 for permissioned bond lifecycle operations, while
maintaining a **public audit anchor on C-Chain** — so external verifiers never require access
to the private L1 to confirm document integrity.

See [ADR-001](adr/ADR-001-avalanche-cchain.md) — the C-Chain decision explicitly anticipates
this evolution.

---

## 2. Avalanche Warp Messaging / Interchain Messaging (ICM)

**Motivation**: The dual-layer architecture (private L1 + public C-Chain) creates a cross-chain
communication requirement:

- Lifecycle events recorded on the private L1 must be relayed to C-Chain for public auditability
- A trusted bridge introduces a new failure point and trust assumption

**Approach**: Use **Avalanche Warp Messaging (AWM) / Interchain Messaging (ICM)** to relay
`EventRecorded` events from the private L1 to a lightweight `PublicAuditAnchor` contract on
C-Chain. ICM provides native, trust-minimised cross-chain message passing without an external
bridge, inheriting Avalanche's consensus security.

---

## 3. ISIN / Regulatory Identifier Integration

When bonds reach the stage of requiring a formal ISIN or equivalent regulatory identifier,
the issuance package anchoring can reference it. This requires coordination with the licensed
MiFID intermediary and potentially a CSD (Central Securities Depository).

---

## 4. Enhanced ESG Reporting

- Machine-readable ESG data feeds: structured JSON anchored alongside PDF reports
- Integration with third-party ESG rating providers and carbon registries
- Automated CO₂ avoidance calculation derived from energy production data

---

## 5. Multi-Currency / Multi-Tenor Support

Extend the domain model to support bonds denominated in multiple currencies and with variable
coupon structures (fixed rate, floating rate, green-linked step-up).

---

## 6. Investor Portal (Regulated Layer)

A dedicated portal where the licensed MiFID intermediary manages the investor registry,
KYC/KYB onboarding, and subscription workflow. This regulated layer interfaces with Rebond's
public audit trail but remains entirely off-chain and under the intermediary's regulated
responsibility.

---

> Items on this roadmap are indicative. Any feature involving regulated financial operations
> must be reviewed and approved by the licensed intermediary before implementation.
