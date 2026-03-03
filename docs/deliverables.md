# Rebond — Build Games Deliverables & Success Metrics

Delivery commitments and success criteria for the **Avalanche Build Games Stage 2** programme.

---

## Deliverables Checklist

| # | Deliverable | Status |
|---|---|---|
| 1 | Functional prototype — deployed demo accessible via URL | ⏳ |
| 2 | GitHub repository with complete, documented code | ⏳ Pivot in progress |
| 3 | Technical implementation notes (contracts, data model, architecture) | ⏳ Pivot in progress |
| 4 | Product walkthrough video (≤ 5 minutes) | ⏳ |

### Walkthrough Video Must Cover

- [ ] Issuer onboarding: connect wallet, accept regulatory engagement
- [ ] Bond token deployment via BondFactory (with engagement checkbox)
- [ ] Investor whitelist management (add/remove addresses)
- [ ] Token minting to whitelisted investors
- [ ] Report publishing with on-chain integrity anchor
- [ ] Public bond page: token info, reporting, lifecycle timeline (no auth required)

---

## On-Chain KPIs

| Metric | Target (demo) |
|---|---|
| Bond tokens deployed via BondFactory | ≥ 2 |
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
| Public bond page accessible without authentication | ≥ 1 |

---

## Demo Environment

| Component | Target |
|---|---|
| Network | Avalanche Fuji testnet |
| Frontend | Vercel preview deployment (auto-deployed from `main`) |
| Contracts | Verified on Snowtrace (Fuji) |
| Seed data | ≥ 1 bond with whitelist, minted tokens, published reports, full lifecycle timeline |

---

## Notes

- The prototype must make the **issuer engagement model explicit in the UI** — the regulatory
  responsibility checkbox and its implications must be visible to reviewers.
- The **public bond page** (token info + reporting) should be accessible without wallet
  connection or authentication — this demonstrates the transparency value proposition.
- KPIs are indicative targets for the programme review panel, not production SLAs.
- Technical implementation notes are covered by [docs/architecture.md](architecture.md) and
  [docs/domain.md](domain.md); supplement with inline code documentation as needed.
