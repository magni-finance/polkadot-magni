# Magni Finance

DeFi lending protocol with isolated markets and yield-generating collateral strategies.

## Packages

| Package | Description |
| --- | --- |
| [contracts](./packages/contracts) | Solidity smart contracts (Cauldrons, Adapters, Account system) |
| [frontend](./packages/frontend) | React dApp for protocol interaction |
| [deployment](./packages/deployment) | Contract addresses and deployment data |
| [typechain](./packages/typechain) | TypeScript contract bindings |
| [common](./packages/common) | Shared utilities and helpers |

## Quick Start

```bash
# Install and build
pnpm install && pnpm run build

# Start local environment
./scripts/local/start-hardhat.sh  # Terminal 1: Hardhat node
./scripts/local/start-react.sh    # Terminal 2: Frontend
```

## Documentation

- [Cauldron Strategy Adapter Architecture](./docs/cauldron-strategy-adapter-architecture.md)
- [Core Contracts](./docs/core-contracts/)
- [Lending Markets](./docs/lending-markets/)
- [Deployment Guide](./docs/deployment/)

## Development

### Test Accounts

```bash
# Hardhat test mnemonic
test test test test test test test test test test test junk
```

### Commands

```bash
pnpm test          # Run all tests
pnpm run build     # Build all packages
pnpm run lint      # Lint code
pnpm run clean     # Clean build artifacts
```
