/**
 * Contract ABIs in human-readable format for viem.
 *
 * Use with viem's `parseAbi()` to get a typed ABI:
 * ```ts
 * import { parseAbi } from "viem";
 * import { LIFECYCLE_EVENT_LOG_ABI } from "@rebond/shared";
 * const abi = parseAbi(LIFECYCLE_EVENT_LOG_ABI);
 * ```
 *
 * @see packages/contracts/src/
 * @see https://viem.sh/docs/abi/parseAbi
 */

/**
 * LifecycleEventLog ABI — on-chain audit trail for bond token milestones.
 *
 * Access control: only the owner of the referenced BondToken contract may record events.
 */
export const LIFECYCLE_EVENT_LOG_ABI = [
  // ── Write ─────────────────────────────────────────────────────────────
  "function recordEvent(address tokenAddress, uint8 eventType, bytes32 docHash, string details)",

  // ── Read ──────────────────────────────────────────────────────────────
  "function getEventCount(address tokenAddress) view returns (uint256)",
  "function getEvent(address tokenAddress, uint256 index) view returns (uint8 eventType, bytes32 docHash, string details, address actor, uint256 timestamp)",

  // ── Events ────────────────────────────────────────────────────────────
  "event EventRecorded(address indexed tokenAddress, uint8 eventType, bytes32 docHash, address actor, uint256 timestamp)",

  // ── Errors ────────────────────────────────────────────────────────────
  "error Unauthorized()",
] as const;

/**
 * BondToken ABI — ERC-20 security token with whitelist, mint, pause, and bond metadata.
 *
 * Access control: owner (issuer) manages whitelist, minting, pausing, and metadata.
 */
export const BOND_TOKEN_ABI = [
  // ── ERC-20 ────────────────────────────────────────────────────────────
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)",
  "function balanceOf(address account) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function transferFrom(address from, address to, uint256 amount) returns (bool)",

  // ── Ownable ───────────────────────────────────────────────────────────
  "function owner() view returns (address)",
  "function renounceOwnership()",
  "function transferOwnership(address newOwner)",

  // ── Pausable ──────────────────────────────────────────────────────────
  "function paused() view returns (bool)",
  "function pause()",
  "function unpause()",

  // ── Bond-specific read ────────────────────────────────────────────────
  "function maxSupply() view returns (uint256)",
  "function issuerHasAcceptedTerms() view returns (bool)",
  "function bondMetadata() view returns (uint256 nominalValue, uint256 couponRate, uint256 couponFrequency, uint256 issuanceDate, uint256 maturityDate)",
  "function isWhitelisted(address account) view returns (bool)",

  // ── Bond-specific write ───────────────────────────────────────────────
  "function whitelistAddress(address account)",
  "function removeFromWhitelist(address account)",
  "function mint(address to, uint256 amount)",
  "function updateBondMetadata((uint256 nominalValue, uint256 couponRate, uint256 couponFrequency, uint256 issuanceDate, uint256 maturityDate) metadata_)",

  // ── Events ────────────────────────────────────────────────────────────
  "event Transfer(address indexed from, address indexed to, uint256 value)",
  "event Approval(address indexed owner, address indexed spender, uint256 value)",
  "event AddressWhitelisted(address indexed account)",
  "event AddressRemovedFromWhitelist(address indexed account)",
  "event BondMetadataUpdated(uint256 nominalValue, uint256 couponRate, uint256 couponFrequency, uint256 issuanceDate, uint256 maturityDate)",
  "event OwnershipTransferred(address indexed previousOwner, address indexed newOwner)",
  "event Paused(address account)",
  "event Unpaused(address account)",

  // ── Errors ────────────────────────────────────────────────────────────
  "error RecipientNotWhitelisted(address recipient)",
  "error MaxSupplyExceeded(uint256 requested, uint256 available)",
  "error AlreadyWhitelisted(address account)",
  "error NotWhitelisted(address account)",
  "error EnforcedPause()",
  "error ExpectedPause()",
  "error OwnableUnauthorizedAccount(address account)",
  "error OwnableInvalidOwner(address owner)",
] as const;

/**
 * BondFactory ABI — deploys and registers BondToken instances.
 *
 * Access: open — any wallet can deploy a bond (issuer engagement required).
 */
export const BOND_FACTORY_ABI = [
  // ── Write ─────────────────────────────────────────────────────────────
  "function deployBond(string name_, string symbol_, uint256 maxSupply_, bool issuerEngagement, (uint256 nominalValue, uint256 couponRate, uint256 couponFrequency, uint256 issuanceDate, uint256 maturityDate) metadata_) returns (address tokenAddress)",

  // ── Read ──────────────────────────────────────────────────────────────
  "function getBondCount() view returns (uint256)",
  "function getBondAtIndex(uint256 index) view returns (address)",
  "function getBondsByIssuer(address issuer) view returns (address[])",

  // ── Events ────────────────────────────────────────────────────────────
  "event BondTokenDeployed(address indexed tokenAddress, address indexed issuer, string name, string symbol, uint256 timestamp)",

  // ── Errors ────────────────────────────────────────────────────────────
  "error IssuerEngagementRequired()",
] as const;

/**
 * ReportingAnchor ABI — on-chain integrity anchoring for bond reporting documents.
 *
 * Access control: only the owner of the referenced BondToken contract may anchor reports.
 */
export const REPORTING_ANCHOR_ABI = [
  // ── Write ─────────────────────────────────────────────────────────────
  "function anchorReport(address tokenAddress, bytes32 docHash, string metadataURI)",

  // ── Read ──────────────────────────────────────────────────────────────
  "function getAnchor(address tokenAddress, bytes32 docHash) view returns (string metadataURI, address actor, uint256 timestamp)",
  "function getAnchorCount(address tokenAddress) view returns (uint256)",

  // ── Events ────────────────────────────────────────────────────────────
  "event ReportAnchored(address indexed tokenAddress, bytes32 docHash, string metadataURI, address actor, uint256 timestamp)",

  // ── Errors ────────────────────────────────────────────────────────────
  "error Unauthorized()",
  "error DuplicateAnchor(address tokenAddress, bytes32 docHash)",
] as const;
