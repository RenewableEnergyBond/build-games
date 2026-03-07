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
- [x] Page accessible at `/bonds/:address` — no authentication required
- [x] Displays: token name, symbol, total supply, max supply
- [x] Displays: bond metadata (nominal value, coupon rate, frequency, issuance date, maturity date)
- [x] Displays: issuer address, contract address, network
- [x] Link to block explorer (Snowtrace) for the token contract
- [x] All data read directly from on-chain (BondToken contract via viem)

---

### E08-02 · Public report list
**As a** public user
**I want** to see all published reports for a bond
**So that** I can review the issuer's disclosures.

**Acceptance criteria**
- [x] List of all anchored reports with name, type, reporting period, anchor date
- [x] Integrity status for each report (hash verified on-chain ✅)
- [x] Download button for report documents
- [x] Verify button (client-side hash check against on-chain anchor)

---

### E08-03 · Public lifecycle timeline
**As a** public user
**I want** to see the bond's lifecycle events
**So that** I can audit its full history.

**Acceptance criteria**
- [x] Timeline component showing all lifecycle events chronologically
- [x] Each event: type, date, actor, details, tx hash link
- [x] No authentication required — data read directly from on-chain

---

### E08-04 · Bond discovery page
**As a** public user
**I want** to browse all bonds deployed via Rebond
**So that** I can discover available bond tokens.

**Acceptance criteria**
- [x] Page at `/bonds` listing all bonds deployed via BondFactory
- [x] Card grid: bond name, symbol, supply, stage, issuer
- [x] Click to navigate to individual bond page (`/bonds/:address`)
- [x] Data sourced from BondFactory registry (on-chain reads via viem)
- [x] Search / filter by name, symbol, issuer address, or token address

---

### E08-05 · Lifecycle stage indicator
**As a** public user
**I want** to see where the bond sits in its lifecycle
**So that** I know the current status at a glance.

**Acceptance criteria**
- [x] Stage progression: Issued → Active → Matured
- [x] Stage derived from on-chain state (totalSupply, maturityDate)
- [x] Visual badge component with icon and colour per stage
- [x] Displayed on both the bond card (list) and the bond detail page
