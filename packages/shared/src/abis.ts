/**
 * Contract ABIs in human-readable format for viem.
 *
 * Use with viem's `parseAbi()` to get a typed ABI:
 * ```ts
 * import { parseAbi } from "viem";
 * import { ROLE_MANAGER_ABI } from "@rebond/shared";
 * const abi = parseAbi(ROLE_MANAGER_ABI);
 * ```
 *
 * @see packages/contracts/src/RoleManager.sol
 * @see https://viem.sh/docs/abi/parseAbi
 */

/**
 * RoleManager ABI — OpenZeppelin AccessControl + custom role constants.
 *
 * Includes all read/write functions and events needed for:
 *   - Querying roles (hasRole, getRoleAdmin)
 *   - Granting/revoking roles (grantRole, revokeRole)
 *   - Listening to role change events (RoleGranted, RoleRevoked)
 */
export const ROLE_MANAGER_ABI = [
  // ── Constants ─────────────────────────────────────────────────────────
  "function DEFAULT_ADMIN_ROLE() view returns (bytes32)",
  "function ISSUER_ROLE() view returns (bytes32)",
  "function OPERATOR_ROLE() view returns (bytes32)",
  "function VIEWER_ROLE() view returns (bytes32)",

  // ── Read ──────────────────────────────────────────────────────────────
  "function hasRole(bytes32 role, address account) view returns (bool)",
  "function getRoleAdmin(bytes32 role) view returns (bytes32)",
  "function supportsInterface(bytes4 interfaceId) view returns (bool)",

  // ── Write ─────────────────────────────────────────────────────────────
  "function grantRole(bytes32 role, address account)",
  "function revokeRole(bytes32 role, address account)",
  "function renounceRole(bytes32 role, address callerConfirmation)",

  // ── Events ────────────────────────────────────────────────────────────
  "event RoleGranted(bytes32 indexed role, address indexed account, address indexed sender)",
  "event RoleRevoked(bytes32 indexed role, address indexed account, address indexed sender)",
  "event RoleAdminChanged(bytes32 indexed role, bytes32 indexed previousAdminRole, bytes32 indexed newAdminRole)",
] as const;
