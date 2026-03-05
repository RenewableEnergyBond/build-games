# E08 — Public Bond Page

## Goal
Provide a publicly accessible page for each bond token, displaying token information,
published reports, and the lifecycle timeline — without requiring authentication.

## User Stories

### E08-01 · Public bond overview
**As a** public user (investor, auditor, regulator)
**I want** to view a bond token's key information by visiting its URL
**So that** I can understand the bond without needing a wallet or account.

**Acceptance criteria**
- [ ] Page accessible at `/bonds/:address` — no authentication required
- [ ] Displays: token name, symbol, total supply, max supply
- [ ] Displays: bond metadata (nominal value, coupon rate, frequency, issuance date, maturity date)
- [ ] Displays: issuer address, contract address, network
- [ ] Link to block explorer (Snowtrace) for the token contract
- [ ] All data read directly from on-chain (BondToken contract via viem)

---

### E08-02 · Public report list
**As a** public user
**I want** to see all published reports for a bond
**So that** I can review the issuer's disclosures.

**Acceptance criteria**
- [ ] List of all anchored reports with name, type, reporting period, anchor date
- [ ] Integrity status for each report (hash verified on-chain ✅)
- [ ] Download button for report documents
- [ ] Verify button (client-side hash check against on-chain anchor)

---

### E08-03 · Public lifecycle timeline
**As a** public user
**I want** to see the bond's lifecycle events
**So that** I can audit its full history.

**Acceptance criteria**
- [ ] Timeline component showing all lifecycle events chronologically
- [ ] Each event: type, date, actor, details, tx hash link
- [ ] No authentication required — data read from Envio indexer or on-chain

---

### E08-04 · Bond discovery page
**As a** public user
**I want** to browse all bonds deployed via Rebond
**So that** I can discover available bond tokens.

**Acceptance criteria**
- [ ] Page at `/bonds` listing all bonds deployed via BondFactory
- [ ] Card grid: bond name, symbol, supply, stage, issuer
- [ ] Click to navigate to individual bond page (`/bonds/:address`)
- [ ] Data sourced from BondFactory registry (on-chain) + Envio indexer
- [ ] Search / filter by name, issuer, or stage

---

### E08-05 · Lifecycle stage indicator
**As a** public user
**I want** to see where the bond sits in its lifecycle
**So that** I know the current status at a glance.

**Acceptance criteria**
- [ ] Stage progression: Draft → Issued → Active → Matured
- [ ] Stage derived from the latest lifecycle event (on-chain or Envio)
- [ ] Visual stepper or badge component
- [ ] Displayed on both the bond card (list) and the bond detail page
