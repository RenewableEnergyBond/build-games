/**
 * Avalanche chain IDs used across the application.
 */
export const CHAIN_ID = {
  FUJI: 43_113,
  MAINNET: 43_114,
} as const;

/**
 * On-chain role identifiers (keccak256 hashes matching RoleManager.sol).
 * Populated in E02-01 once the contract is implemented.
 */
export const ROLES = {
  ISSUER: "ISSUER_ROLE",
  OPERATOR: "OPERATOR_ROLE",
  VIEWER: "VIEWER_ROLE",
} as const;
