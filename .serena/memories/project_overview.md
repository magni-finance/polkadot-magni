# Magni Finance - Project Overview

## Purpose
Magni Finance is a DeFi lending protocol with isolated markets and yield-generating collateral strategies. It's built on a Cauldron-based lending system derived from Abracadabra Money's architecture.

## Architecture
- **Monorepo Structure**: pnpm workspace managing multiple packages
- **Core Components**:
  - Cauldrons: Core lending pools managing collateral and debt
  - Account System: User account abstraction with proxy pattern
  - Registry: Central contract registration and management
  - Call Policies: Access control and whitelisting
  - MagniBTC Token: Primary debt token

## Package Structure
- `packages/contracts/`: Solidity smart contracts (Hardhat-based)
- `packages/frontend/`: React frontend application (Vite + TypeScript)
- `packages/common/`: Shared TypeScript utilities and types
- `packages/deployment/`: Contract deployment data and types
- `packages/typechain/`: Generated TypeScript bindings from contracts
- `packages/price-utils/`: Price calculation utilities

## Key Features
- Isolated lending markets
- Yield-generating collateral strategies
- ERC4626-style vault integration (replacing BentoBox)
- Account abstraction for improved UX
- Cross-chain deployment support

## Networks Supported
- Local Hardhat
- Core DAO Testnet
- Mitosis Testnet
- (Additional networks configurable)
