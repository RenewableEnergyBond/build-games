# E05 — Investor Whitelist & Token Distribution

## Goal
Allow issuers to manage the investor whitelist (on-chain KYC reflection) and
mint bond tokens to whitelisted addresses.

## User Stories

### E05-01 · Add investor to whitelist
**As an** Issuer
**I want** to add an investor address to the bond token's whitelist
**So that** this address is authorised to receive tokens.

**Acceptance criteria**
- [x] Input field for Ethereum address with validation (checksummed)
- [x] Optional: label / name for the address (stored locally or via indexer, not on-chain)
- [x] Transaction: `BondToken.whitelistAddress(address)` via viem
- [x] UI shows tx status: pending → confirmed
- [x] `AddressWhitelisted` event emitted and visible in the investor list

---

### E05-02 · Remove investor from whitelist
**As an** Issuer
**I want** to remove an investor address from the whitelist
**So that** they can no longer receive tokens (revocation).

**Acceptance criteria**
- [x] "Remove" action on each whitelisted address
- [x] Confirmation dialog before sending the transaction
- [x] Transaction: `BondToken.removeFromWhitelist(address)` via viem
- [x] `AddressRemovedFromWhitelist` event emitted

---

### E05-03 · Investor list view
**As an** Issuer
**I want** to see all whitelisted investors and their token balances
**So that** I have a clear view of my investor registry.

**Acceptance criteria**
- [x] Table: address, label (if any), whitelist status, token balance
- [x] Balances read from `BondToken.balanceOf(address)` on-chain
- [x] Count of whitelisted addresses displayed
- [ ] Export to CSV (optional for MVP)

---

### E05-04 · Mint tokens to investor
**As an** Issuer
**I want** to mint bond tokens to a whitelisted investor address
**So that** they receive their allocation.

**Acceptance criteria**
- [x] Mint form: select investor address (from whitelist), enter amount
- [x] Client-side check: amount does not exceed remaining supply (`maxSupply - totalSupply`)
- [x] Transaction: `BondToken.mint(address, amount)` via viem
- [x] UI shows tx status: pending → confirmed
- [x] Updated balance displayed immediately after confirmation

---

### E05-05 · Supply overview
**As an** Issuer
**I want** to see the current supply state of my bond token
**So that** I know how much has been minted vs. the maximum.

**Acceptance criteria**
- [x] Display: `totalSupply` / `maxSupply` with progress bar
- [x] Number of unique token holders
- [x] All data read from on-chain (BondToken contract)
