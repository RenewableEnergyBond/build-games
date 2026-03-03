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
 * @see packages/contracts/src/LifecycleEventLog.sol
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
