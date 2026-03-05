/**
 * Shared TypeScript types for bond-related data structures.
 *
 * These types mirror on-chain structures and provide a consistent
 * interface across frontend composables and components.
 */

/** On-chain bond metadata — mirrors BondToken.BondMetadata struct. */
export interface BondMetadata {
  /** Nominal value in euro cents (e.g. 100_00 = €100.00). */
  readonly nominalValue: bigint;
  /** Coupon rate in basis points (e.g. 500 = 5.00%). */
  readonly couponRate: bigint;
  /** Coupon frequency — payments per year (e.g. 2 = semi-annual). */
  readonly couponFrequency: bigint;
  /** Issuance date as UNIX timestamp. */
  readonly issuanceDate: bigint;
  /** Maturity date as UNIX timestamp. */
  readonly maturityDate: bigint;
}

/** Form-level bond metadata before conversion to on-chain types. */
export interface BondFormMetadata {
  /** Nominal value in euros (human-readable). */
  readonly nominalValue: number;
  /** Coupon rate as percentage (e.g. 5.0 = 5%). */
  readonly couponRate: number;
  /** Coupon frequency — payments per year. */
  readonly couponFrequency: number;
  /** Issuance date as ISO string (YYYY-MM-DD). */
  readonly issuanceDate: string;
  /** Maturity date as ISO string (YYYY-MM-DD). */
  readonly maturityDate: string;
}

/** Form-level bond creation data (all fields before on-chain deployment). */
export interface BondCreationForm {
  /** ERC-20 token name. */
  readonly name: string;
  /** ERC-20 token symbol. */
  readonly symbol: string;
  /** Maximum token supply (raw, 18 decimals). */
  readonly maxSupply: number;
  /** Bond metadata fields. */
  readonly metadata: BondFormMetadata;
  /** Issuer regulatory engagement acceptance. */
  readonly issuerEngagement: boolean;
}

/** Bond lifecycle stage — derived from on-chain state. */
export type BondStage = "ISSUED" | "ACTIVE" | "MATURED";

/** Summary of a deployed bond token for dashboard display. */
export interface BondSummary {
  /** On-chain contract address. */
  readonly tokenAddress: `0x${string}`;
  /** ERC-20 token name. */
  readonly name: string;
  /** ERC-20 token symbol. */
  readonly symbol: string;
  /** Current total supply. */
  readonly totalSupply: bigint;
  /** Maximum supply cap. */
  readonly maxSupply: bigint;
  /** Whether the contract is paused. */
  readonly paused: boolean;
  /** On-chain bond metadata. */
  readonly metadata: BondMetadata;
  /** Owner (issuer) address. */
  readonly owner: `0x${string}`;
  /** Derived lifecycle stage. */
  readonly stage: BondStage;
}

/** Transaction status for deployment UI. */
export type TransactionStatus = "idle" | "pending" | "confirming" | "confirmed" | "error";

/** Investor entry — combines on-chain whitelist status with balance and optional local label. */
export interface InvestorInfo {
  /** Investor wallet address (checksummed). */
  readonly address: `0x${string}`;
  /** Optional human-readable label (stored in localStorage, not on-chain). */
  readonly label?: string;
  /** Whether the address is currently whitelisted on-chain. */
  readonly isWhitelisted: boolean;
  /** Token balance (raw 18-decimal bigint). */
  readonly balance: bigint;
}
