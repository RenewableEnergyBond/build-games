# E02 — Smart Contracts (Core)

## Goal
Implement, test, and deploy the platform contracts and the bond token template on
Avalanche C-Chain, enabling issuers to deploy tokenised bonds with whitelist,
reporting anchoring, and lifecycle tracking.

> Refer to `docs/domain.md` for entity definitions and `docs/architecture.md` for contract design.

## User Stories

### E02-01 · RoleManager contract
**As an** Admin
**I want** an on-chain role registry using AccessControl
**So that** only authorised issuers can deploy bond tokens.

**Acceptance criteria**
- [x] Roles: `ISSUER_ROLE`, `VIEWER_ROLE`
- [x] Role grant/revoke emits auditable events
- [x] Default admin role assigned to deployer
- [x] 100% test coverage on role transitions

---

### E02-02 · BondToken contract
**As an** Issuer
**I want** an ERC-20 security token with transfer restrictions and bond metadata
**So that** I can represent a bond instrument on-chain with investor control.

**Acceptance criteria**
- [ ] ERC-20 standard with `Ownable` and `Pausable` (OpenZeppelin)
- [ ] Whitelist: `whitelistAddress(address)` / `removeFromWhitelist(address)` — owner only
- [ ] Transfer restriction: `_update()` override rejects transfers to non-whitelisted addresses
- [ ] Mint: `mint(address to, uint256 amount)` — owner only, enforces `maxSupply`
- [ ] Bond metadata stored on-chain: `nominalValue`, `couponRate`, `couponFrequency`, `issuanceDate`, `maturityDate`
- [ ] `updateBondMetadata()` — owner only
- [ ] `issuerHasAcceptedTerms` flag set at construction — immutable
- [ ] Events: `AddressWhitelisted`, `AddressRemovedFromWhitelist`, `BondMetadataUpdated`
- [ ] 100% test coverage

---

### E02-03 · BondFactory contract
**As an** Issuer
**I want** a factory that deploys BondToken instances
**So that** bond deployment is standardised and registered on-chain.

**Acceptance criteria**
- [ ] `deployBond(...)` restricted to `ISSUER_ROLE` (via RoleManager)
- [ ] Requires `issuerEngagement == true` parameter — reverts without it
- [ ] Stores a registry of all deployed bond token addresses
- [ ] `getBondCount()` / `getBondAtIndex(uint256)` for enumeration
- [ ] `getBondsByIssuer(address)` for issuer-specific listing
- [ ] Emits `BondTokenDeployed(address indexed tokenAddress, address indexed issuer, string name, string symbol, uint256 timestamp)`
- [ ] 100% test coverage

---

### E02-04 · ReportingAnchor contract
**As an** Issuer
**I want** to anchor report document hashes on-chain linked to a bond token
**So that** published reporting has tamper-evident integrity.

**Acceptance criteria**
- [ ] `anchorReport(address tokenAddress, bytes32 docHash, string metadataURI)` — restricted to token owner
- [ ] Duplicate `(tokenAddress, docHash)` is rejected (`DuplicateAnchor` error)
- [ ] `getAnchor(address tokenAddress, bytes32 docHash)` → `(metadataURI, actor, timestamp)` — publicly readable
- [ ] `getAnchorCount(address tokenAddress)` for enumeration
- [ ] Emits `ReportAnchored(address indexed tokenAddress, bytes32 docHash, string metadataURI, address actor, uint256 timestamp)`
- [ ] 100% test coverage

---

### E02-05 · LifecycleEventLog contract (adapted)
**As an** Issuer
**I want** to record typed lifecycle events for a bond token
**So that** the full bond timeline is auditable.

**Acceptance criteria**
- [ ] Event types as enum: `TOKEN_DEPLOYED`, `REPORT_PUBLISHED`, `COUPON_SCHEDULED`, `PAYMENT_CONFIRMED`, `MATURITY_REACHED`
- [ ] `recordEvent(address tokenAddress, EventType, bytes32 docHash, string details)` — restricted to token owner
- [ ] `getEventCount(address tokenAddress)` / `getEvent(address tokenAddress, uint256 index)` for reads — publicly readable
- [ ] Emits `EventRecorded(address indexed tokenAddress, EventType, bytes32 docHash, address actor, uint256 timestamp)`
- [ ] 100% test coverage

---

### E02-06 · Deploy scripts & verification
**As a** developer
**I want** reproducible deploy scripts for Fuji and Mainnet
**So that** deployments are predictable and contracts are verified on Snowtrace.

**Acceptance criteria**
- [ ] `forge script` deploys platform contracts (RoleManager, BondFactory, ReportingAnchor, LifecycleEventLog)
- [ ] Constructor args and deployed addresses logged to `packages/shared/deployments/`
- [ ] Contracts verified on Snowtrace after deploy
