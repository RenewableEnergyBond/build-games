# E03 — Authentication

## Goal
Provide a seamless authentication flow for issuers using Privy, including embedded
wallet creation for non-crypto-native users.

## User Stories

### E03-01 · Authentication flow
**As an** Issuer
**I want** to authenticate via email and have a wallet ready automatically
**So that** I can interact with the platform without prior blockchain knowledge.

**Acceptance criteria**
- [x] Auth provider integrated (Privy)
- [x] Wallet auto-created for email-only users (embedded wallet)
- [x] Session persisted across page reloads
- [x] Logout clears session and wallet connection
