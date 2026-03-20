# AccountFactory Contract

- [Overview](#overview)
  - [Key Features](#key-features)
- [Technical Specification](#technical-specification)
  - [Contract Inheritance](#contract-inheritance)
  - [State Variables](#state-variables)
- [Core Functions](#core-functions)
  - [Account Creation](#account-creation)
    - [createAccount](#createaccount)
  - [Version Management](#version-management)
    - [addAccountImplementation](#addaccountimplementation)
  - [Validation](#validation)
    - [isAccount](#isaccount)
- [Usage Examples](#usage-examples)
  - [Creating User Accounts](#creating-user-accounts)
  - [Version Management](#version-management-1)
- [Security Considerations](#security-considerations)

The AccountFactory contract manages the creation and versioning of user account proxies in the Magni Finance protocol. It implements a factory pattern with upgradeable logic and version management for account implementations.

**Contract Location**: `packages/contracts/contracts/account/AccountFactory.sol` **Solidity Version**: 0.8.23 **License**: UNLICENSED

## Overview

The AccountFactory serves as the central point for creating and managing user accounts. Each user can have exactly one account, and the factory maintains the relationship between user addresses and their corresponding account contracts.

### Key Features

- **Single Account Per User**: Enforces one account per EOA address
- **Version Management**: Supports multiple account implementation versions
- **Upgradeability**: UUPS upgradeable pattern for factory logic
- **Registry Integration**: Coordinates with protocol registry

## Technical Specification

### Contract Inheritance

```solidity
contract AccountFactory is IAccountFactory, OwnableUpgradeable, UUPSUpgradeable
```

### State Variables

```solidity
uint256 internal _version;                              // Current version
mapping(address => address) public override accounts;  // owner => account
IRegistry public override registry;                     // Protocol registry
mapping(uint256 => address) public accountImplementation;  // version => implementation
```

## Core Functions

### Account Creation

#### createAccount

```solidity
function createAccount(address accountOwner) external override returns (address account)
```

**Purpose**: Create a new account proxy for a user **Access**: Public **Parameters**:

- `accountOwner`: Address that will own the account

**Requirements**:

- User must not already have an account
- Creates AccountProxy with current implementation version
- Initializes account with owner and factory references

**Returns**: Address of the created account proxy

**Events**: Emits `AccountCreated(accountOwner, account)`

### Version Management

#### addAccountImplementation

```solidity
function addAccountImplementation(uint256 _newVersion, address _implementation) external override onlyOwner
```

**Purpose**: Add a new account implementation version **Access**: Owner only **Parameters**:

- `_newVersion`: Version number (must be higher than current)
- `_implementation`: Address of implementation contract

**Requirements**:

- Implementation address cannot be zero
- Version must not already exist
- New version must be higher than current version

### Validation

#### isAccount

```solidity
function isAccount(address _account) public view override returns (bool)
```

**Purpose**: Validate if an address is a legitimate account created by this factory **Access**: Public view **Parameters**:

- `_account`: Address to validate

**Logic**: Attempts to call `owner()` on the address and checks if it matches factory records

## Usage Examples

### Creating User Accounts

```typescript
// Check if user has existing account
const existingAccount = await accountFactory.accounts(userAddress);

if (existingAccount === ethers.ZeroAddress) {
  // Create new account
  const tx = await accountFactory.createAccount(userAddress);
  const receipt = await tx.wait();

  // Get account address from event
  const event = receipt.logs.find((log) => log.topics[0] === accountFactory.interface.getEventTopic('AccountCreated'));
  const accountAddress = event.args.account;
}
```

### Version Management

```typescript
// Add new implementation version
await accountFactory.addAccountImplementation(2, newImplementationAddress);

// Users can upgrade their accounts
const account = new ethers.Contract(accountAddress, AccountABI, signer);
await account.upgrade(2);
```

## Security Considerations

- **Owner Control**: Factory owner can add new implementations
- **One Account Per User**: Prevents account proliferation
- **Version Validation**: Ensures implementation addresses are valid
- **Upgrade Safety**: Users control their own account upgrades
