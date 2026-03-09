# Rebond — Build Games Deliverables & Success Metrics

Delivery commitments and success criteria for the **Avalanche Build Games 2026** programme.

---

## Deliverables Checklist

| # | Deliverable | Status |
|---|---|---|
| 1 | Functional prototype — deployed demo accessible via URL | ⏳ |
| 2 | GitHub repository with complete, documented code | ⏳ |
| 3 | Technical implementation notes (contracts, data model, architecture) | ✅ |
| 4 | Product walkthrough video (≤ 5 minutes) | ⏳ |

### Walkthrough Video Must Cover

- [x] Issuer onboarding: connect wallet, accept regulatory engagement
- [x] Security tokenization via BondFactory (with engagement checkbox)
- [x] Investor whitelist management (add/remove addresses)
- [x] Token minting to whitelisted investors
- [x] Report publishing with on-chain integrity anchor
- [x] Public security page: token info, reporting, lifecycle timeline (no auth required)

---

## On-Chain KPIs

| Metric | Target (demo) |
|---|---|
| Securities tokenized via BondFactory | ≥ 2 |
| Report anchors written | ≥ 3 |
| Lifecycle events recorded | ≥ 3 |
| Investors whitelisted | ≥ 3 |
| Unique actor addresses interacting | ≥ 2 |

---

## Product KPIs

| Metric | Target (demo) |
|---|---|
| Complete issuer flow demonstrated end-to-end | ≥ 1 |
| Reports published with on-chain anchor | ≥ 2 |
| Public security page accessible without authentication | ≥ 1 |

---

## Demo Environment

| Component | Target |
|---|---|
| Network | Avalanche Fuji testnet |
| Frontend | Cloudflare Pages deployment (auto-deployed from `main`) |
| Contracts | Verified on Snowtrace (Fuji) |
| Seed data | ≥ 1 security with whitelist, minted tokens, published reports, full lifecycle timeline |

---

## Notes

- The prototype must make the **issuer engagement model explicit in the UI** — the regulatory
  responsibility checkbox and its implications must be visible to reviewers.
- The **public security page** (token info + reporting) should be accessible without wallet
  connection or authentication — this demonstrates the transparency value proposition.
- KPIs are indicative targets for the programme review panel, not production SLAs.
- Technical implementation notes are covered by [docs/architecture.md](architecture.md) and
  [docs/domain.md](domain.md); supplement with inline code documentation as needed.
