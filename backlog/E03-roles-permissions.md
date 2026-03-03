# E03 — Auth & Roles

## Goal
Implement end-to-end role management: authentication, on-chain role checks,
off-chain mirroring in Supabase RLS, and a UI for role administration.

## User Stories

### E03-01 · Authentication flow
**As a** user (Admin, Issuer, or Viewer)
**I want** to sign in via email or wallet
**So that** I can access the platform without prior crypto experience.

**Acceptance criteria**
- [x] Auth provider integrated (Privy)
- [x] Wallet auto-created for email-only users (embedded wallet)
- [x] Session persisted across page reloads
- [x] Logout clears session and wallet connection

---

### E03-02 · Off-chain role mirroring
**As a** developer
**I want** on-chain roles mirrored in Supabase with RLS policies
**So that** read-only queries do not require RPC calls.

**Acceptance criteria**
- [x] Supabase `user_roles` table with `address`, `role`
- [x] RLS policies enforce Viewer read-only, Issuer full access
- [x] A sync mechanism updates Supabase when on-chain roles change (indexer event or webhook)

---

### E03-03 · Role administration UI
**As an** Admin
**I want** to grant or revoke roles from the web app
**So that** I control who can issue bonds and who can view.

**Acceptance criteria**
- [x] Admin page listing current roles
- [x] Grant role form: address + role → on-chain tx → Supabase sync
- [x] Revoke role → on-chain tx → Supabase sync

---

### E03-04 · Role-based UI guards
**As a** Viewer
**I want** to only see actions I am allowed to perform
**So that** the interface is clean and I cannot trigger unauthorized transactions.

**Acceptance criteria**
- [x] Navigation and action buttons adapt to the connected user's role
- [x] Unauthorized contract calls are blocked client-side before tx submission
- [x] Fallback: contract reverts with clear error if a restricted function is called
