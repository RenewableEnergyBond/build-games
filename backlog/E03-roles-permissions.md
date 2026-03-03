# E03 — Auth & Roles — ARCHIVED

> **Status**: Archived — roles and permissions have been removed from the platform.
> Permissions are now derived from `BondToken.owner()` on-chain.
> No off-chain role registry, no Supabase mirroring, no admin UI for roles.

## What Remains

### E03-01 · Authentication flow (KEPT)

Authentication via Privy is still active and required for all write operations.

- [x] Auth provider integrated (Privy)
- [x] Wallet auto-created for email-only users (embedded wallet)
- [x] Session persisted across page reloads
- [x] Logout clears session and wallet connection

### ~~E03-02 · Off-chain role mirroring~~ — REMOVED
### ~~E03-03 · Role administration UI~~ — REMOVED
### ~~E03-04 · Role-based UI guards~~ — REMOVED
