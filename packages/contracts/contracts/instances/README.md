# Cauldron Instances

- [Overview](#overview)
- [Instance Types](#instance-types)
  - [1. Simple Instance (`/simple`)](#1-simple-instance-simple)
  - [2. ERC4626 Instance (`/erc4626`)](#2-erc4626-instance-erc4626)
  - [3. SmartChef Instance (`/smart-chef`)](#3-smartchef-instance-smart-chef)
- [Architecture Patterns](#architecture-patterns)
  - [Adapter Pattern](#adapter-pattern)
- [Testing](#testing)

Specialized Cauldron and Adapter implementations for different collateral and yield strategies in Magni Finance.

## Overview

Each Cauldron instance consists of:

- **Cauldron**: Lending/borrowing logic with strategy-specific validation
- **Adapter**: Bridge between Cauldron and yield strategy
- **Strategy** (optional): External yield-generating mechanism

## Instance Types

### 1. Simple Instance (`/simple`)

Direct holding of non-rebasing ERC20 tokens.

**Components**:
- `SimpleCauldron.sol` - Cauldron for non-rebasing collateral
- `SimpleAdapter.sol` - Direct token holding with 1:1 share ratio

**Characteristics**:
- No external yield strategy required
- 1:1 share-to-asset conversion
- Supports yield-bearing tokens (wstETH, LBTC)

**Use Cases**:
- Non-rebasing ERC20 tokens
- Wrapped staking derivatives (wstETH, LBTC)

### 2. ERC4626 Instance (`/erc4626`)

Integration with ERC4626-compliant yield vaults.

**Components**:
- `ERC4626Cauldron.sol` - Cauldron for ERC4626 vaults
- `ERC4626Adapter.sol` - Bridge to ERC4626 vaults
- `MockERC4626Strategy.sol` - Mock vault for testing

**Characteristics**:
- Compatible with any ERC4626 vault
- Automatic yield accrual
- Dynamic share pricing
- Transferable ERC20 shares

**Use Cases**:
- Yearn Finance vaults
- Compound/Aave wrappers
- Any ERC4626-compliant protocol

### 3. SmartChef Instance (`/smart-chef`)

Integration with PancakeSwap-style staking pools.

**Components**:
- `SmartChefCauldron.sol` - Cauldron for staking pools
- `SmartChefAdapter.sol` - Staking pool interface
- `MockSmartChefStrategy.sol` - Mock staking pool for testing

**Characteristics**:
- Non-transferable staking positions
- Dual token system (stake + reward)
- Time-based rewards
- Per-user accounting

**Use Cases**:
- PancakeSwap SmartChef
- Staking/farming protocols
- LP token staking

## Architecture Patterns

### Adapter Pattern

Adapters implement `IAdapter` with these requirements:

1. **No Storage**: Only immutables and constants (delegatecall-safe)
2. **Standard Interface**: Uniform deposit/redeem/conversion functions
3. **Delegatecall Design**: Called from Account contracts
4. **Abstraction Layer**: Isolates strategy complexity from Cauldrons

## Testing

Mock contracts for development and testing:

- `MockERC4626Strategy.sol` - ERC4626 vault simulation with manual rewards
- `MockSmartChefStrategy.sol` - SmartChef staking pool simulation

Enable controlled testing of yield mechanics without mainnet deployments.
