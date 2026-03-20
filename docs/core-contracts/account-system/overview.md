# Account System Overview

- [Architecture Overview](#architecture-overview)
- [Core Components](#core-components)
  - [1. AccountFactory](#1-accountfactory)
  - [2. AccountProxy](#2-accountproxy)
  - [3. Account (Implementation)](#3-account-implementation)
- [Key Features](#key-features)
  - [🔐 Enhanced Security Model](#-enhanced-security-model)
  - [⚡ Advanced Functionality](#-advanced-functionality)
  - [🔄 Upgradeability](#-upgradeability)
- [Security Architecture](#security-architecture)
  - [Call Validation Flow](#call-validation-flow)
  - [Validation Levels](#validation-levels)
  - [Multi-Cauldron Solvency](#multi-cauldron-solvency)
- [Integration Patterns](#integration-patterns)
  - [Account Creation](#account-creation)
  - [Function Execution](#function-execution)
  - [Adapter Integration](#adapter-integration)
- [Error Handling](#error-handling)
  - [Common Errors](#common-errors)
  - [Error Recovery Patterns](#error-recovery-patterns)
- [Gas Optimization](#gas-optimization)
  - [Deployment Costs](#deployment-costs)
  - [Execution Costs](#execution-costs)
  - [Optimization Strategies](#optimization-strategies)
- [Testing Strategies](#testing-strategies)
  - [Unit Testing](#unit-testing)
  - [Integration Testing](#integration-testing)
- [Migration and Upgrades](#migration-and-upgrades)
  - [Implementation Upgrades](#implementation-upgrades)
  - [Data Migration](#data-migration)
- [Best Practices](#best-practices)
  - [Development Guidelines](#development-guidelines)
  - [Security Considerations](#security-considerations)

The Magni Finance Account System provides smart contract-based user accounts that enable secure, upgradeable, and feature-rich interactions with the protocol. Unlike traditional DeFi protocols that interact directly with Externally Owned Accounts (EOAs), Magni Finance uses a sophisticated account abstraction layer.

## Architecture Overview

The Account System consists of three main components working together:

```mermaid
graph TB
    subgraph "User Layer"
        EOA[User EOA]
    end

    subgraph "Account System"
        Factory[Account Factory]
        Proxy[Account Proxy]
        Implementation[Account Implementation]
    end

    subgraph "Protocol Integration"
        Registry[Registry]
        CallPolicy[Call Policy]
        Cauldrons[Cauldron Contracts]
    end

    EOA -->|"Creates Account"| Factory
    Factory -->|"Deploys"| Proxy
    Proxy -->|"Delegates To"| Implementation

    Factory -.->|"References"| Registry
    Implementation -.->|"Validates With"| CallPolicy
    Implementation -->|"Interacts With"| Cauldrons

    style Proxy fill:#e1f5fe
    style CallPolicy fill:#fff3e0
    style Cauldrons fill:#f3e5f5
```

## Core Components

### 1. AccountFactory

- **Role**: Creates and manages user account proxies
- **Pattern**: Factory pattern with version management
- **Upgradeability**: UUPS upgradeable proxy
- **Ownership**: One account per user address

### 2. AccountProxy

- **Role**: Minimal proxy forwarding calls to implementation
- **Pattern**: EIP-1167 minimal proxy with beacon functionality
- **Gas Efficiency**: Extremely low deployment cost
- **Persistence**: Maintains same address across upgrades

### 3. Account (Implementation)

- **Role**: Core business logic for user interactions
- **Pattern**: Implementation contract for proxy delegation
- **Features**: Function execution, validation, meta-transactions
- **Security**: Call whitelisting and solvency checks

## Key Features

### 🔐 Enhanced Security Model

**Function Whitelisting**:

- All external calls validated through CallPolicy contract
- Only approved function signatures can be executed
- Target contract validation prevents malicious interactions

**Solvency Protection**:

- Automatic health checks after operations
- Prevents users from creating under-collateralized positions
- Multi-cauldron solvency validation

**Access Control**:

- Owner-only execution for sensitive operations
- Cauldron-authorized calls for protocol operations
- Reentrancy protection on all external calls

### ⚡ Advanced Functionality

**Meta-Transaction Support**:

- EIP-712 structured data signing
- Gasless transactions through relayers
- Permit-based token approvals

**WETH Integration**:

- Automatic ETH wrapping in receive function
- Seamless ETH/WETH conversions
- Improved user experience for ETH deposits

**Delegate Calls**:

- Safe execution of adapter functions
- Protocol-specific logic execution
- Validation of delegate call targets

### 🔄 Upgradeability

**Implementation Upgrades**:

- Version-based implementation management
- User-initiated upgrades to newer versions
- Backwards compatibility maintenance

**Storage Persistence**:

- Account state preserved across upgrades
- Persistent account addresses
- Version tracking in storage slots

## Security Architecture

### Call Validation Flow

```mermaid
sequenceDiagram
    participant User
    participant Account
    participant CallPolicy
    participant Target
    participant Cauldron

    Note over User,Cauldron: Function Call Validation

    User->>Account: execute(target, value, data)
    Account->>Account: Extract function selector
    Account->>CallPolicy: isAllowed(target, selector)
    CallPolicy-->>Account: Return validation result

    alt Function Allowed
        Account->>Target: Call target function
        Target-->>Account: Return result
        Account->>Cauldron: Check solvency (if required)
        Account-->>User: Return success
    else Function Not Allowed
        Account-->>User: Revert with error
    end
```

### Validation Levels

The CallPolicy supports three validation levels:

1. **NONE (0)**: Function not allowed, immediate rejection
2. **BASIC (1)**: Function allowed, no additional checks
3. **CHECK_SOLVENCY (2)**: Function allowed, solvency check required

### Multi-Cauldron Solvency

For operations requiring solvency checks, the account validates health across all relevant cauldrons:

```solidity
function _postExecute(address[] memory _cauldrons, ICallPolicy.AllowedTypes _allowed) internal view {
    address owner_ = _owner;

    if (_allowed == ICallPolicy.AllowedTypes.CHECK_SOLVENCY) {
        for (uint256 i = 0; i < _cauldrons.length; i++) {
            if (!ICauldron(_cauldrons[i]).isSolvent(owner_)) {
                revert NotSolvent();
            }
        }
    }
}
```

## Integration Patterns

### Account Creation

**Single Account Per User**:

```typescript
// Check existing account
const existingAccount = await accountFactory.accounts(userAddress);

if (existingAccount === ethers.ZeroAddress) {
  // Create new account
  const tx = await accountFactory.createAccount(userAddress);
  const receipt = await tx.wait();

  // Extract account address from event
  const event = receipt.logs.find((log) => log.topics[0] === accountFactory.interface.getEventTopic('AccountCreated'));
  const accountAddress = event.args.account;
}
```

### Function Execution

**Basic Execution**:

```typescript
const account = new ethers.Contract(accountAddress, AccountABI, signer);

// Execute whitelisted function
const calldata = targetContract.interface.encodeFunctionData('functionName', [...args]);
const tx = await account.execute(targetContract.address, 0, calldata);
```

**With Permit (Gasless)**:

```typescript
// Sign permit for token approval
const permit = await signERC20Permit(token, account.address, amount, deadline);

// Execute with permit
const tx = await account.permitAndExecute(
  token.address, // token
  amount, // amount
  deadline, // deadline
  permit.v,
  permit.r,
  permit.s, // signature
  targetContract.address, // target
  0, // value
  calldata, // data
);
```

### Adapter Integration

**Deposit/Redeem Operations**:

```typescript
// Deposit to strategy through adapter
const shares = await account.deposit(
  adapterAddress, // adapter
  assetAmount, // assets to deposit
  accountAddress, // recipient
);

// Redeem from strategy
const assets = await account.redeem(
  adapterAddress, // adapter
  shareAmount, // shares to redeem
  userAddress, // recipient
  accountAddress, // owner
);
```

## Error Handling

### Common Errors

```solidity
error InvalidLength();                    // Data length too short for selector extraction
error NotAllowedFunction(bytes4 selector); // Function not whitelisted
error NotSolvent();                       // Account failed solvency check
```

### Error Recovery Patterns

**Function Not Allowed**:

```typescript
try {
  await account.execute(target, value, data);
} catch (error) {
  if (error.message.includes('NotAllowedFunction')) {
    // Function needs to be whitelisted
    console.log('Function requires whitelisting');
    // Guide user to request whitelisting
  }
}
```

**Solvency Check Failed**:

```typescript
try {
  await account.execute(target, value, data);
} catch (error) {
  if (error.message.includes('NotSolvent')) {
    // User needs to add collateral or repay debt
    console.log('Account health check failed');
    // Guide user to improve account health
  }
}
```

## Gas Optimization

### Deployment Costs

- **AccountProxy**: ~50,000 gas (minimal proxy pattern)
- **Account Creation**: ~100,000 gas total including initialization
- **Comparison**: ~10x cheaper than full contract deployment

### Execution Costs

- **Direct EOA Call**: ~21,000 gas base
- **Account Proxy Call**: ~24,000 gas (+validation overhead)
- **Additional Cost**: ~3,000 gas for security benefits

### Optimization Strategies

**Batch Operations**:

```solidity
// Execute multiple operations in single transaction
function executeBatch(
    address[] calldata targets,
    uint256[] calldata values,
    bytes[] calldata datas
) external onlyOwner {
    for (uint256 i = 0; i < targets.length; i++) {
        _execute(targets[i], values[i], datas[i], false);
    }
}
```

**Pre-computed Addresses**:

```typescript
// Predict account address before deployment
const salt = ethers.solidityPackedKeccak256(['address'], [userAddress]);
const predictedAddress = ethers.getCreate2Address(
  factoryAddress,
  salt,
  ethers.solidityPackedKeccak256(['bytes'], [proxyBytecode]),
);
```

## Testing Strategies

### Unit Testing

**Account Creation**:

```typescript
describe('AccountFactory', () => {
  it('should create unique account per user', async () => {
    const tx = await accountFactory.createAccount(user1.address);
    const receipt = await tx.wait();

    const account1 = await accountFactory.accounts(user1.address);
    expect(account1).to.not.equal(ethers.ZeroAddress);

    // Second user gets different account
    await accountFactory.createAccount(user2.address);
    const account2 = await accountFactory.accounts(user2.address);
    expect(account2).to.not.equal(account1);
  });
});
```

**Function Validation**:

```typescript
describe('Account Security', () => {
  it('should reject non-whitelisted functions', async () => {
    const account = await getAccountFor(user.address);
    const maliciousCalldata = '0xdeadbeef';

    await expect(account.execute(target.address, 0, maliciousCalldata)).to.be.revertedWithCustomError(
      account,
      'NotAllowedFunction',
    );
  });
});
```

### Integration Testing

**Multi-Contract Interactions**:

```typescript
describe('Account Integration', () => {
  it('should maintain solvency across operations', async () => {
    const account = await getAccountFor(user.address);

    // Deposit collateral
    await account.execute(cauldron.address, 0, cauldron.interface.encodeFunctionData('addCollateral', [amount]));

    // Borrow maximum allowed
    const maxBorrow = await cauldron.maxBorrow(account.address);
    await account.execute(cauldron.address, 0, cauldron.interface.encodeFunctionData('borrow', [maxBorrow]));

    expect(await cauldron.isSolvent(account.address)).to.be.true;
  });
});
```

## Migration and Upgrades

### Implementation Upgrades

**Version Management**:

```solidity
// Account implementation upgrade
function upgrade(uint256 _version) public override onlyOwner {
    require(_version > 0, "version: zero");

    address implementation = IAccountFactory(_factory).accountImplementation(_version);
    require(implementation != address(0), "implementation: zero address");

    StorageSlot.getUint256Slot(ACCOUNT_VERSION_SLOT).value = _version;
}
```

**Storage Layout Preservation**:

```solidity
// Storage slots for persistent data
bytes32 internal constant ACCOUNT_VERSION_SLOT =
    bytes32(uint256(keccak256("magni.account.version")) - 1);
bytes32 internal constant BEACON_SLOT =
    bytes32(uint256(keccak256("eip1967.proxy.beacon")) - 1);
```

### Data Migration

**State Preservation**:

- Account ownership and factory reference persist
- User balances and allowances maintained
- Cauldron positions remain unchanged

**Upgrade Process**:

1. Deploy new implementation version
2. Register version in AccountFactory
3. Users upgrade individually via `upgrade()` function
4. Old implementations remain functional

## Best Practices

### Development Guidelines

**Function Whitelisting**:

- Whitelist functions before user testing
- Use batch whitelisting for multiple functions
- Consider solvency check requirements

**Error Handling**:

- Implement proper error messages
- Handle validation failures gracefully
- Provide user-friendly error descriptions

**Gas Optimization**:

- Batch multiple operations when possible
- Cache external calls within transactions
- Use view functions for validation checks

### Security Considerations

**Access Control**:

- Verify owner before sensitive operations
- Validate all external call targets
- Implement proper reentrancy protection

**Upgrade Safety**:

- Test upgrades thoroughly on testnets
- Maintain backwards compatibility
- Document storage layout changes

**Monitoring**:

- Monitor account creation patterns
- Track upgrade adoption rates
- Watch for unusual calling patterns

---

_The Account System is the foundation of user interaction with Magni Finance, providing security, upgradeability, and enhanced functionality while maintaining gas efficiency and user experience._
