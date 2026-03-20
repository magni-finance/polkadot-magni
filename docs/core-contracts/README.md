# Core Contracts

- [Architecture Overview](#architecture-overview)
- [Contract Categories](#contract-categories)
  - [🏛️ Registry System](#️-registry-system)
  - [👤 Account System](#-account-system)
  - [🪙 Token Contracts](#-token-contracts)
  - [🔐 Access Control](#-access-control)
- [Integration Patterns](#integration-patterns)
  - [Account Creation Flow](#account-creation-flow)
  - [Function Call Validation](#function-call-validation)
- [Security Model](#security-model)
  - [Multi-Layer Security](#multi-layer-security)
  - [Access Control Matrix](#access-control-matrix)
- [Development Guidelines](#development-guidelines)
  - [Contract Interaction Patterns](#contract-interaction-patterns)
  - [Error Handling](#error-handling)
  - [Gas Optimization](#gas-optimization)
- [Upgrade Patterns](#upgrade-patterns)
  - [AccountFactory Upgrades](#accountfactory-upgrades)
  - [Account Implementation Upgrades](#account-implementation-upgrades)
  - [Registry Upgrades](#registry-upgrades)
- [Testing Considerations](#testing-considerations)
  - [Unit Test Patterns](#unit-test-patterns)
  - [Integration Test Patterns](#integration-test-patterns)
- [Version History](#version-history)

The core contracts form the foundation of the Magni Finance protocol, providing essential infrastructure services including user account management, contract registry, token functionality, and access control.

## Architecture Overview

The core contracts are designed with separation of concerns and modularity in mind:

```
Registry (Central Coordinator)
    ├── AccountFactory (User Account Creation)
    ├── CallPolicy (Access Control)
    └── MagniBTC (Debt Token)

Account System
    ├── AccountFactory (Proxy Creation)
    ├── Account (Implementation Logic)
    └── AccountProxy (Minimal Proxy)
```

## Contract Categories

### 🏛️ [Registry System](./registry/)

**Purpose**: Central coordination and validation of all protocol components

**Key Contract**:

- **[Registry](./registry/Registry.md)** - Main registry contract managing all protocol relationships

**Responsibilities**:

- Contract validation and authorization
- Mapping relationships between strategies, adapters, and cauldrons
- Protocol component discovery and enumeration

### 👤 [Account System](./account-system/)

**Purpose**: User account abstraction with enhanced security and upgradeability

**Key Contracts**:

- **[AccountFactory](./account-system/AccountFactory.md)** - Creates and manages user account proxies
- **[Account](./account-system/Account.md)** - Core account implementation with lending functionality
- **[AccountProxy](./account-system/AccountProxy.md)** - Minimal proxy pattern for upgradeable accounts
- **[Account System Overview](./account-system/overview.md)** - Comprehensive architecture guide

**Key Features**:

- Smart contract wallet functionality
- Function call whitelisting and validation
- Meta-transaction support via EIP-712
- Automatic solvency checks
- Upgradeable implementation logic

### 🪙 [Token Contracts](./token/)

**Purpose**: Protocol debt token with restricted minting/burning

**Key Contract**:

- **[MagniBTC](./token/MagniBTC.md)** - Primary debt token of the protocol

**Features**:

- ERC20 compatible with custom mint/burn functionality
- Cauldron-only minting restrictions
- Registry-based access control

### 🔐 [Access Control](./access-control/)

**Purpose**: Function whitelisting and security validation for account interactions

**Key Contract**:

- **[CallWhitelist](./access-control/CallWhitelist.md)** - Function whitelist and validation system

**Security Features**:

- Function signature whitelisting
- Target contract validation
- Post-execution solvency checks
- Different validation levels (NONE, BASIC, CHECK_SOLVENCY)

## Integration Patterns

### Account Creation Flow

```mermaid
sequenceDiagram
    participant User
    participant AccountFactory
    participant AccountProxy
    participant Account
    participant Registry

    User->>AccountFactory: createAccount(owner)
    AccountFactory->>AccountProxy: new AccountProxy()
    AccountProxy->>Account: initialize(owner, factory)
    AccountFactory->>Registry: Register account relationship
    AccountFactory-->>User: Return account address
```

### Function Call Validation

```mermaid
sequenceDiagram
    participant Account
    participant CallPolicy
    participant Registry
    participant Target

    Account->>CallPolicy: isAllowed(target, selector)
    CallPolicy->>Registry: getCauldrons(target)
    Registry-->>CallPolicy: Return cauldrons
    CallPolicy-->>Account: Return validation result
    Account->>Target: Execute call (if allowed)
    Account->>Account: Post-execution solvency check
```

## Security Model

### Multi-Layer Security

1. **Registry Validation**: All contracts must be registered and validated
2. **Function Whitelisting**: Only approved functions can be called by accounts
3. **Solvency Checks**: Automatic validation of account health after operations
4. **Access Modifiers**: Role-based access control throughout the system
5. **Proxy Upgrades**: Controlled upgrade paths for implementation logic

### Access Control Matrix

| Contract       | Function       | Caller Restrictions | Additional Checks           |
| -------------- | -------------- | ------------------- | --------------------------- |
| Registry       | updateCauldron | Owner only          | Strategy/adapter validation |
| AccountFactory | createAccount  | Anyone              | One account per owner       |
| Account        | execute        | Owner only          | CallPolicy validation       |
| MagniBTC       | mint           | Cauldrons only      | Registry validation         |
| CallWhitelist  | setWhitelisted | Owner only          | Target validation           |

## Development Guidelines

### Contract Interaction Patterns

**Creating User Accounts**:

```typescript
// Check if user already has account
const existingAccount = await accountFactory.accounts(userAddress);
if (existingAccount === ethers.ZeroAddress) {
  // Create new account
  const tx = await accountFactory.createAccount(userAddress);
  const receipt = await tx.wait();
  const accountAddress = receipt.logs[0].args.account;
}
```

**Validating Function Calls**:

```typescript
// Check if function is whitelisted
const [cauldrons, allowedType] = await callPolicy.isAllowed(targetContract, functionSelector);

if (allowedType === 0) {
  // NONE
  throw new Error('Function not allowed');
}
```

**Registry Lookups**:

```typescript
// Get all cauldrons for a strategy
const cauldrons = await registry.getCauldrons(strategyAddress);

// Validate contract types
const isValidCauldron = await registry.isCauldron(cauldronAddress);
const isValidAdapter = await registry.isAdapter(adapterAddress);
```

### Error Handling

**Common Error Patterns**:

- `ZeroValue()` - Attempting to set zero address or value
- `AlreadyExists()` - Resource already exists (duplicate account, etc.)
- `WrongOrder()` - Invalid version ordering in upgrades
- `NotAllowedFunction()` - Function not whitelisted in CallPolicy
- `NotSolvent()` - Account fails solvency check after operation

### Gas Optimization

**Batch Operations**:

- Use array functions in CallWhitelist for multiple updates
- Combine registry updates in single transactions
- Pre-compute account addresses using CREATE2 patterns

**View Function Optimization**:

- Cache registry lookups in frontend applications
- Use multicall patterns for batch queries
- Implement pagination for large result sets

## Upgrade Patterns

### AccountFactory Upgrades

- UUPS upgradeable pattern with owner-controlled upgrades
- Version management for account implementations
- Backwards compatibility maintained through interface stability

### Account Implementation Upgrades

- Beacon proxy pattern allows individual account upgrades
- Version tracking through storage slots
- User-initiated upgrades with implementation validation

### Registry Upgrades

- Standard OpenZeppelin upgradeable contracts
- Migration handling for new contract types
- Event emission for tracking state changes

## Testing Considerations

### Unit Test Patterns

```typescript
describe('AccountFactory', () => {
  it('should create account for new user', async () => {
    const tx = await accountFactory.createAccount(user.address);
    const receipt = await tx.wait();

    expect(await accountFactory.accounts(user.address)).to.not.equal(ethers.ZeroAddress);
    expect(receipt.logs[0].args.owner).to.equal(user.address);
  });
});
```

### Integration Test Patterns

```typescript
describe('Core Contract Integration', () => {
  it('should enforce call policy validation', async () => {
    const account = await accountFactory.createAccount(user.address);

    // Should revert for non-whitelisted function
    await expect(account.execute(targetContract, 0, unauthorizedCalldata)).to.be.revertedWith('NotAllowedFunction');
  });
});
```

## Version History

- **v1.0.0**: Initial core contract deployment with basic functionality
- **v1.1.0**: Enhanced CallPolicy with solvency checks
- **v1.2.0**: Account upgrade functionality and version management
- **Current**: v1.2.0

---

_For specific contract implementations and technical details, explore the individual contract documentation in the subdirectories._
