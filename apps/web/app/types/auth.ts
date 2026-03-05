/**
 * Auth types for the Rebond application.
 *
 * These types provide a Privy-agnostic interface for the authentication layer,
 * so that the rest of the app does not depend directly on Privy SDK types.
 * If the auth provider changes (see ADR-003 re-evaluation triggers), only
 * the plugin and composable need updating.
 */

/** Authentication method used to sign in. */
export type AuthMethod = "email" | "wallet";

/** Minimal user representation exposed to the application. */
export interface AuthUser {
  /** Privy user ID (e.g. "did:privy:abc123") */
  readonly id: string;
  /** Email address, if the user signed in via email */
  readonly email: string | undefined;
  /** Ethereum wallet address (embedded or external) */
  readonly walletAddress: string | undefined;
  /** How the user authenticated */
  readonly authMethod: AuthMethod;
}

/** Current authentication state. */
export type AuthState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "authenticated"; user: AuthUser };

/** Steps of the email OTP login flow. */
export type EmailLoginStep =
  | "idle"
  | "sending-code"
  | "awaiting-code"
  | "verifying"
  | "done"
  | "error";
