# @rebond/contracts

Solidity smart contracts for the Rebond platform, deployed on Avalanche C-Chain.

## Contracts

| Contract | Description |
|---|---|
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
