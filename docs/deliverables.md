# Rebond — Build Games Deliverables & Success Metrics

Delivery commitments and success criteria for the **Avalanche Build Games Stage 2** programme.

---

## Deliverables Checklist

| # | Deliverable | Status |
|---|---|---|
| 1 | Functional prototype — deployed demo accessible via URL | ⏳ |
| 2 | GitHub repository with complete, documented code | ✅ E01 + E02 + E03 done |
| 3 | Technical implementation notes (contracts, data model, architecture) | ✅ Contracts + auth + roles documented |
| 4 | Product walkthrough video (≤ 5 minutes) | ⏳ |

### Walkthrough Video Must Cover

- [ ] Project / SPV page (overview, documents, lifecycle stage indicator)
- [ ] Document anchoring + integrity verification flow
- [ ] Issuance package anchoring (closing proof)
- [ ] Lifecycle event timeline (audit trail)
- [ ] Report publishing workflow (ESG + performance metrics)

---

## On-Chain KPIs

| Metric | Target (demo) |
|---|---|
| Document anchors written | ≥ 5 |
| Lifecycle events recorded | ≥ 3 |
| Unique actor addresses interacting | ≥ 2 |

---

## Product KPIs

| Metric | Target (demo) |
|---|---|
| Projects / SPVs showcased in the prototype | ≥ 1 |
| Reports published with on-chain anchor | ≥ 2 |
| Dashboard views / downloads during demo validation | Qualitative — reviewed by jury |

---

## Demo Environment

| Component | Target |
|---|---|
| Network | Avalanche Fuji testnet |
| Frontend | Vercel preview deployment (auto-deployed from `main`) |
| Contracts | Verified on Snowtrace (Fuji) |
| Seed data | ≥ 1 project with documents, 1 issuance package, full lifecycle timeline |

---

## Notes

- The prototype must make the **compliance framing explicit in the UI** — the role of the
  blockchain layer (auditability only) and the disclaimer must be visible to reviewers.
- KPIs are indicative targets for the programme review panel, not production SLAs.
- Technical implementation notes are covered by [docs/architecture.md](architecture.md) and
  [docs/domain.md](domain.md); supplement with inline code documentation as needed.
