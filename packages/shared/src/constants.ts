/**
 * Avalanche chain IDs used across the application.
 */
export const CHAIN_ID = {
  FUJI: 43_113,
  MAINNET: 43_114,
} as const;

/**
 * On-chain role identifiers (keccak256 hashes matching RoleManager.sol).
 * These are the bytes32 values used in AccessControl.hasRole / grantRole / revokeRole.
 */
export const ROLES = {
  /** keccak256("ISSUER_ROLE") */
  ISSUER:
    "0x114e74f6ea3bd819998f78687bfcb11b140da08e9b7d222fa9c1f1ba1f2aa122" as const,
  /** keccak256("OPERATOR_ROLE") */
  OPERATOR:
    "0x97667070c54ef182b0f5858b034beac1b6f3089aa2d3188bb1e8929f4fa9b929" as const,
  /** keccak256("VIEWER_ROLE") */
  VIEWER:
    "0x4e8c8e9ca39468bb90c81b80f979119441019fdac7cbbbd930e0a604f8777d1d" as const,
  /** OpenZeppelin DEFAULT_ADMIN_ROLE = bytes32(0) */
  DEFAULT_ADMIN:
    "0x0000000000000000000000000000000000000000000000000000000000000000" as const,
} as const;

/**
 * Human-readable role names matching the Solidity constants.
 */
export const ROLE_NAMES = {
  [ROLES.ISSUER]: "Issuer",
  [ROLES.OPERATOR]: "Operator",
  [ROLES.VIEWER]: "Viewer",
  [ROLES.DEFAULT_ADMIN]: "Admin",
} as const;

/**
 * Lifecycle event types matching LifecycleEventLog.EventType enum (uint8 values).
 */
export const LIFECYCLE_EVENT_TYPE = {
  ISSUANCE_COMPLETED: 0,
  PACKAGE_ANCHORED: 1,
  REPORT_PUBLISHED: 2,
  COUPON_SCHEDULED: 3,
  PAYMENT_CONFIRMED: 4,
  MATURITY_REACHED: 5,
} as const;

/**
 * Human-readable lifecycle event labels.
 */
export const LIFECYCLE_EVENT_LABELS: Record<number, string> = {
  [LIFECYCLE_EVENT_TYPE.ISSUANCE_COMPLETED]: "Issuance Completed",
  [LIFECYCLE_EVENT_TYPE.PACKAGE_ANCHORED]: "Package Anchored",
  [LIFECYCLE_EVENT_TYPE.REPORT_PUBLISHED]: "Report Published",
  [LIFECYCLE_EVENT_TYPE.COUPON_SCHEDULED]: "Coupon Scheduled",
  [LIFECYCLE_EVENT_TYPE.PAYMENT_CONFIRMED]: "Payment Confirmed",
  [LIFECYCLE_EVENT_TYPE.MATURITY_REACHED]: "Maturity Reached",
} as const;
