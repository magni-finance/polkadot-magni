# Account Contract

- [Overview](#overview)
  - [Key Features](#key-features)
- [Technical Specification](#technical-specification)
  - [Contract Inheritance](#contract-inheritance)
  - [Core Functionality](#core-functionality)
    - [Function Execution](#function-execution)
    - [Adapter Operations](#adapter-operations)
- [Security Architecture](#security-architecture)
  - [Call Validation Process](#call-validation-process)
  - [Validation Levels](#validation-levels)
- [Usage Examples](#usage-examples)
  - [Basic Function Execution](#basic-function-execution)
  - [Meta-Transaction Support](#meta-transaction-support)
  - [Strategy Integration](#strategy-integration)
- [Error Handling](#error-handling)
- [Upgrade Mechanism](#upgrade-mechanism)

The Account contract provides the core implementation logic for user accounts in Magni Finance. It enables secure function execution, meta-transactions, and integration with the protocol's lending functionality through validated interactions.

**Contract Location**: `packages/contracts/contracts/account/Account.sol` **Solidity Version**: 0.8.23 **License**: UNLICENSED

## Overview

The Account contract serves as a smart contract wallet specifically designed for DeFi interactions. It implements comprehensive security measures including function whitelisting, solvency checks, and controlled execution patterns.

### Key Features

- **Secure Execution**: All external calls validated through CallPolicy
- **Meta-Transactions**: EIP-712 support for gasless operations
- **WETH Integration**: Automatic ETH wrapping for seamless UX
- **Adapter Integration**: Direct interaction with yield strategies
- **Upgradeability**: Version-controlled implementation upgrades

## Technical Specification

### Contract Inheritance

```solidity
contract Account is IAccount, AccountStorage, AccountBase, AccountConstant, EIP712Upgradeable
```

### Core Functionality

#### Function Execution

**execute**: Primary function for external contract calls

```solidity
function execute(
    address _target,
    uint256 _value,
    bytes calldata _data
) external payable nonReentrant onlyOwner returns (bytes memory)
```

**permitAndExecute**: Execute with ERC20 permit for gasless approvals

```solidity
function permitAndExecute(
    address _token,
    uint256 _amount,
    uint256 _deadline,
    uint8 _v, bytes32 _r, bytes32 _s,
    address _target,
    uint256 _value,
    bytes calldata _data
) external payable override nonReentrant onlyOwner returns (bytes memory)
```

#### Adapter Operations

**deposit**: Deposit assets to yield strategies

```solidity
function deposit(
    address _adapter,
    uint256 _assets,
    address _recipient
) external onlyOwner nonReentrant returns (uint256 shares)
```

**redeem**: Withdraw assets from yield strategies

```solidity
function redeem(
    address _adapter,
    uint256 _shares,
    address _recipient,
    address _owner
) external override onlyOwnerOrCauldron nonReentrant returns (uint256 assets)
```

## Security Architecture

### Call Validation Process

1. **Pre-Execution**: Validates function signature and target through CallPolicy
2. **Execution**: Performs the actual external call with error handling
3. **Post-Execution**: Runs solvency checks if required by CallPolicy

### Validation Levels

- **NONE**: Function rejected immediately
- **BASIC**: Function allowed, no additional checks
- **CHECK_SOLVENCY**: Function allowed, account health verified afterward

## Usage Examples

### Basic Function Execution

```typescript
const account = new ethers.Contract(accountAddress, AccountABI, signer);

// Execute whitelisted function
const calldata = targetContract.interface.encodeFunctionData('functionName', [args]);
await account.execute(targetContract.address, 0, calldata);
```

### Meta-Transaction Support

```typescript
// Sign permit for gasless approval
const permit = await signERC20Permit(token, account.address, amount, deadline);

// Execute with permit
await account.permitAndExecute(
  token.address,
  amount,
  deadline,
  permit.v,
  permit.r,
  permit.s,
  targetContract.address,
  0,
  calldata,
);
```

### Strategy Integration

```typescript
// Deposit to yield strategy
const shares = await account.deposit(adapterAddress, assetAmount, accountAddress);

// Redeem from strategy
const assets = await account.redeem(adapterAddress, shares, userAddress, accountAddress);
```

## Error Handling

Common errors include:

- `NotAllowedFunction(bytes4)`: Function not whitelisted
- `NotSolvent()`: Account health check failed
- `InvalidLength()`: Insufficient data for function selector

## Upgrade Mechanism

Users can upgrade their account implementation:

```typescript
await account.upgrade(newVersionNumber);
```

The upgrade validates the new implementation exists and updates the version storage slot while preserving all account state.
