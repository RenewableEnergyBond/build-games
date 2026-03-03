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
- [ ] Form fields: token name, symbol, decimals, max supply
- [ ] Bond metadata fields: nominal value (€), coupon rate (%), coupon frequency, issuance date, maturity date
- [ ] Network selection: Avalanche C-Chain (Fuji for MVP)
- [ ] Client-side validation before submission
- [ ] Draft saved in Supabase (not yet deployed)

---

### E04-02 · Regulatory engagement checkbox
**As an** Issuer
**I want** to explicitly accept regulatory responsibility before deploying
**So that** the legal obligations are clear and recorded on-chain.

**Acceptance criteria**
- [ ] Mandatory checkbox: "I confirm that I bear full regulatory responsibility for this issuance"
- [ ] Disclaimer text explaining what Rebond does and does not do
- [ ] Checkbox state passed to `BondFactory.deployBond()` — deployment reverts without it
- [ ] Engagement flag stored immutably in the deployed `BondToken` contract

---

### E04-03 · Token deployment transaction
**As an** Issuer
**I want** to deploy the bond token on-chain via BondFactory
**So that** the token exists on Avalanche and I can manage it.

**Acceptance criteria**
- [ ] Transaction sent via `viem` `writeContract` to `BondFactory.deployBond()`
- [ ] UI shows tx status: pending → confirming → deployed
- [ ] On confirmation, token address stored in Supabase
- [ ] `TOKEN_DEPLOYED` lifecycle event recorded automatically
- [ ] Bond appears in the issuer's dashboard

---

### E04-04 · Issuer bond dashboard
**As an** Issuer
**I want** a dashboard listing all bonds I have deployed
**So that** I can navigate between my issuances.

**Acceptance criteria**
- [ ] Card grid with bond name, symbol, supply, stage, last activity
- [ ] Data sourced from BondFactory registry + Supabase metadata
- [ ] Link to individual bond management page
- [ ] Only shows bonds where connected wallet is the owner

---

### E04-05 · Bond management page
**As an** Issuer
**I want** a dedicated page for each bond with tabs for different actions
**So that** I can manage all aspects of a bond in one place.

**Acceptance criteria**
- [ ] Overview tab: token info (name, symbol, supply, bond terms, contract address)
- [ ] Investors tab: whitelist management (see E05)
- [ ] Reports tab: reporting publication (see E06)
- [ ] Timeline tab: lifecycle events (see E07)
- [ ] Link to block explorer (Snowtrace) for the token contract
