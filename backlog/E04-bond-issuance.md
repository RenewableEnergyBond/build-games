# E04 — Bond Token Issuance

## Goal
Provide a guided issuer flow to configure, deploy, and manage tokenised bonds
on Avalanche C-Chain via the BondFactory.

## User Stories

### E04-01 · Bond creation form
**As an** Issuer
**I want** to configure a new bond token with all required parameters
**So that** I can prepare the token for deployment.

**Acceptance criteria**
- [x] Form fields: token name, symbol, decimals, max supply
- [x] Bond metadata fields: nominal value (€), coupon rate (%), coupon frequency, issuance date, maturity date
- [x] Network selection: Avalanche C-Chain (Fuji for MVP)
- [x] Client-side validation before submission

---

### E04-02 · Regulatory engagement checkbox
**As an** Issuer
**I want** to explicitly accept regulatory responsibility before deploying
**So that** the legal obligations are clear and recorded on-chain.

**Acceptance criteria**
- [x] Mandatory checkbox: "I confirm that I bear full regulatory responsibility for this issuance"
- [x] Disclaimer text explaining what Rebond does and does not do
- [x] Checkbox state passed to `BondFactory.deployBond()` — deployment reverts without it
- [x] Engagement flag stored immutably in the deployed `BondToken` contract

---

### E04-03 · Token deployment transaction
**As an** Issuer
**I want** to deploy the bond token on-chain via BondFactory
**So that** the token exists on Avalanche and I can manage it.

**Acceptance criteria**
- [x] Transaction sent via `viem` `writeContract` to `BondFactory.deployBond()`
- [x] UI shows tx status: pending → confirming → deployed
- [x] On confirmation, token address available from BondFactory registry (on-chain)
- [x] `TOKEN_DEPLOYED` lifecycle event recorded automatically
- [x] Bond appears in the issuer's dashboard

---

### E04-04 · Issuer bond dashboard
**As an** Issuer
**I want** a dashboard listing all bonds I have deployed
**So that** I can navigate between my issuances.

**Acceptance criteria**
- [x] Card grid with bond name, symbol, supply, stage, last activity
- [x] Data sourced from BondFactory registry (on-chain)
- [x] Link to individual bond management page
- [x] Only shows bonds where connected wallet is the owner

---

### E04-05 · Bond management page
**As an** Issuer
**I want** a dedicated page for each bond with tabs for different actions
**So that** I can manage all aspects of a bond in one place.

**Acceptance criteria**
- [x] Overview tab: token info (name, symbol, supply, bond terms, contract address)
- [x] Investors tab: whitelist management (see E05)
- [x] Reports tab: reporting publication (see E06)
- [x] Timeline tab: lifecycle events (see E07)
- [x] Link to block explorer (Snowtrace) for the token contract
