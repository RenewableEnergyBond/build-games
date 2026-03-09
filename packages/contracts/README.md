# @rebond/contracts

Solidity smart contracts for Rebond RWA infrastructure, deployed on Avalanche C-Chain.

## Contracts

| Contract | Description |
|---|---|
| `BondFactory.sol` | Tokenizes security tokens, enforces issuer engagement, maintains registry |
| `BondToken.sol` | ERC-20 security token with whitelist, pausable, RWA metadata (per-security) |
| `ReportingAnchor.sol` | Stores keccak256 hash + metadata URI for hash-verified reporting |
| `LifecycleEventLog.sol` | Typed lifecycle event recording (auth via BondToken.owner()) |

> See [docs/architecture.md](../../docs/architecture.md) for the full contract design.

## Development

```bash
# Build contracts
forge build

# Run tests
forge test

# Run tests with gas report
forge test --gas-report

# Format Solidity files
forge fmt
```

## Deployment

```bash
# Deploy to Fuji testnet
forge script script/Deploy.s.sol --rpc-url $AVALANCHE_RPC_URL --broadcast --verify
```

Deployed addresses are tracked in `packages/shared/deployments/`.
