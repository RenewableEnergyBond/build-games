# ADR-003 — On-Chain Roles Mirrored in Supabase RLS

**Date**: 2026-02-28
**Status**: ~~Accepted~~ → **Superseded**

> **Superseded**: The entire role registry (`RoleManager.sol`) and Supabase mirroring layer
> have been removed. Permissions are now derived from `BondToken.owner()` on-chain.
> There is no off-chain role table, no RLS policies, and no sync mechanism.
> This ADR is kept for historical context only.

---

## Context

Role-based access control must be enforced at two distinct layers:

1. **On-chain** — only authorised wallets can write document anchors and lifecycle events,
   enforced by `RoleManager.sol` (OpenZeppelin `AccessControl`)
2. **Off-chain** — the frontend and Supabase backend must gate read access to project data,
   documents, and reports based on the authenticated user's role

The naive approach — querying the contract via RPC for every role check on every page load —
has significant drawbacks:

- Each check adds an RPC round-trip, increasing latency and coupling UI to RPC availability
- Supabase Row Level Security (RLS) policies cannot natively call an EVM contract
- During high-traffic demo periods, RPC rate limits could degrade the user experience

## Decision

**Mirror on-chain roles in a Supabase `user_roles` table, enforced via RLS policies.**

The sync mechanism:

1. On-chain `RoleGranted` / `RoleRevoked` events (emitted by OpenZeppelin `AccessControl`) are
   picked up by the **Envio indexer**
2. Envio triggers a webhook → a **Supabase Edge Function** updates the `user_roles` table
3. Supabase **RLS policies** reference `user_roles` to gate all table-level access

The `user_roles` table schema: `address`, `role`, `granted_at`, `synced_at`.

The on-chain contract remains the **source of truth**.
Supabase is a **read-optimised replica** of role assignments.

## Consequences

- **Performance** — role checks on page load are simple Supabase queries; no RPC calls required
  for read operations
- **Consistency window** — there is a short delay (typically seconds) between an on-chain role
  change and the Supabase replica reflecting it (Envio indexer latency + Edge Function execution)
- **Acceptable failure mode** — a newly granted user may briefly see "access denied" in the UI
  while already authorised on-chain; the UI must surface this with a clear, actionable error
  message (e.g. "Role update propagating — retry in a few seconds")
- **Sync health monitoring** — `synced_at` allows detection of stale sync; an alert should be
  raised if `synced_at` lags the current time by more than a configurable threshold
- **Integration tests required** — the full sync path (role grant → on-chain event → indexer →
  Edge Function → Supabase) must be covered by integration tests before production deployment
