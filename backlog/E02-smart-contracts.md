# E02 — Smart Contracts (Core)

## Goal
Implement, test, and deploy the platform contracts and the bond token template on
Avalanche C-Chain, enabling issuers to deploy tokenised bonds with whitelist,
reporting anchoring, and lifecycle tracking.

> Refer to `docs/domain.md` for entity definitions and `docs/architecture.md` for contract design.

## User Stories

### E02-01 · BondToken contract
**As an** Issuer
**I want** an ERC-20 security token with transfer restrictions and bond metadata
**So that** I can represent a bond instrument on-chain with investor control.

**Acceptance criteria**
- [x] ERC-20 standard with `Ownable` and `Pausable` (OpenZeppelin)
- [x] Whitelist: `whitelistAddress(address)` / `removeFromWhitelist(address)` — owner only
- [x] Transfer restriction: `_update()` override rejects transfers to non-whitelisted addresses
- [x] Mint: `mint(address to, uint256 amount)` — owner only, enforces `maxSupply`
- [x] Bond metadata stored on-chain: `nominalValue`, `couponRate`, `couponFrequency`, `issuanceDate`, `maturityDate`
- [x] `updateBondMetadata()` — owner only
- [x] `issuerHasAcceptedTerms` flag set at construction — immutable
- [x] Events: `AddressWhitelisted`, `AddressRemovedFromWhitelist`, `BondMetadataUpdated`
- [x] 100% test coverage

---

### E02-02 · BondFactory contract
**As an** Issuer
**I want** a factory that deploys BondToken instances
**So that** bond deployment is standardised and registered on-chain.

**Acceptance criteria**
- [x] `deployBond(...)` open to any authenticated wallet (issuer = deployer = BondToken.owner())
- [x] Requires `issuerEngagement == true` parameter — reverts without it
- [x] Stores a registry of all deployed bond token addresses
- [x] `getBondCount()` / `getBondAtIndex(uint256)` for enumeration
- [x] `getBondsByIssuer(address)` for issuer-specific listing
- [x] Emits `BondTokenDeployed(address indexed tokenAddress, address indexed issuer, string name, string symbol, uint256 timestamp)`
- [x] 100% test coverage

---

### E02-03 · ReportingAnchor contract
**As an** Issuer
**I want** to anchor report document hashes on-chain linked to a bond token
**So that** published reporting has tamper-evident integrity.

**Acceptance criteria**
- [x] `anchorReport(address tokenAddress, bytes32 docHash, string metadataURI)` — restricted to token owner
- [x] Duplicate `(tokenAddress, docHash)` is rejected (`DuplicateAnchor` error)
- [x] `getAnchor(address tokenAddress, bytes32 docHash)` → `(metadataURI, actor, timestamp)` — publicly readable
- [x] `getAnchorCount(address tokenAddress)` for enumeration
- [x] Emits `ReportAnchored(address indexed tokenAddress, bytes32 docHash, string metadataURI, address actor, uint256 timestamp)`
- [x] 100% test coverage

---

### E02-04 · LifecycleEventLog contract
**As an** Issuer
**I want** to record typed lifecycle events for a bond token
**So that** the full bond timeline is auditable.

**Acceptance criteria**
- [x] Event types as enum: `ISSUANCE_COMPLETED`, `REPORT_PUBLISHED`, `COUPON_SCHEDULED`, `PAYMENT_CONFIRMED`, `MATURITY_REACHED`
- [x] `recordEvent(address tokenAddress, EventType, bytes32 docHash, string details)` — restricted to token owner
- [x] `getEventCount(address tokenAddress)` / `getEvent(address tokenAddress, uint256 index)` for reads — publicly readable
- [x] Emits `EventRecorded(address indexed tokenAddress, EventType, bytes32 docHash, address actor, uint256 timestamp)`
- [x] 100% test coverage

---

### E02-05 · Deploy scripts & verification
**As a** developer
**I want** reproducible deploy scripts for Fuji and Mainnet
**So that** deployments are predictable and contracts are verified on Snowtrace.

**Acceptance criteria**
- [x] `forge script` deploys platform contracts (BondFactory, ReportingAnchor, LifecycleEventLog)
- [x] Constructor args and deployed addresses logged to `packages/shared/deployments/`
- [ ] Contracts verified on Snowtrace after deploy
