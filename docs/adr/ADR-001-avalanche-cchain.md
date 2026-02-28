# ADR-001 — Target Network: Avalanche C-Chain

**Date**: 2026-02-28
**Status**: Accepted

---

## Context

The project requires a public, tamper-evident ledger for document hashes and lifecycle events.
Candidate networks were evaluated against the following criteria:

- EVM compatibility (reuse of Solidity toolchain, OpenZeppelin, wagmi/viem)
- Low and predictable transaction costs (anchoring may be frequent during active bond lifecycle)
- Institutional credibility and network stability
- Availability of a public testnet suitable for iterative development and demos
- Ecosystem tooling: indexers, block explorers, wallet infrastructure

## Decision

**Use Avalanche C-Chain** for all on-chain operations in the MVP.

Rationale:

- **EVM-compatible** — full Solidity / Foundry / wagmi / viem stack applies without modification
- **Sub-second finality** — anchoring transactions confirm in ~1–2 seconds, suitable for UX flows
- **Low gas costs** — anchoring 100 documents costs a fraction of equivalent Ethereum mainnet cost
- **Fuji testnet** — public, stable testnet; suitable for demo, CI integration, and QA
- **Snowtrace explorer** — contract verification and public auditability out of the box
- **Build Games context** — Avalanche is the programme sponsor; C-Chain is the natural MVP target
  before evaluating a dedicated L1

## Consequences

- All contracts are deployed on Avalanche C-Chain (chain ID `43114` mainnet / `43113` Fuji testnet)
- Frontend wagmi/viem configuration targets Avalanche only; no multi-chain support in MVP
- Contract verification targets Snowtrace (Fuji and Mainnet)
- Deployed contract addresses are tracked in `packages/shared/deployments/`
- **Post-MVP**: evaluate a dedicated **Avalanche L1** for enterprise-grade throughput, SLA
  guarantees, and network-level permissioning — see [roadmap](../roadmap.md) and the ICM/Warp
  Messaging considerations for cross-chain public anchoring
