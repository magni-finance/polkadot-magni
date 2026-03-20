# Interface Reference

- [Core Interfaces](#core-interfaces)
  - [🏛️ IRegistry](#️-iregistry)
  - [👤 IAccount \& IAccountFactory](#-iaccount--iaccountfactory)
  - [🪙 IMagniBTC](#-imagni-btc)
  - [🔐 ICallPolicy](#-icallpolicy)
- [Market Interfaces](#market-interfaces)
  - [🏦 ICauldron](#-icauldron)
  - [⚡ IStrategy \& IAdapter](#-istrategy--iadapter)
  - [🔮 IOracle](#-ioracle)
- [Integration Patterns](#integration-patterns)
  - [Interface Composition](#interface-composition)
  - [Account System Integration](#account-system-integration)
  - [Usage Examples](#usage-examples)
- [Interface Evolution](#interface-evolution)
  - [Version Compatibility](#version-compatibility)
  - [Extension Patterns](#extension-patterns)
  - [Testing Interfaces](#testing-interfaces)

Magni Finance smart contracts are built around well-defined interfaces that promote modularity, testability, and clear separation of concerns. This section provides comprehensive documentation for all protocol interfaces.

## Core Interfaces

### 🏛️ [IRegistry](./interface-reference.md#iregistry)

Central registry interface managing protocol component relationships and validation.

**Key Functions**:

- Component validation (`isCauldron`, `isAdapter`)
- Component discovery (`getCauldrons`)
- Component management (`updateAdapter`)

### 👤 [IAccount](./interface-reference.md#iaccount) & [IAccountFactory](./interface-reference.md#iaccountfactory)

User account management interfaces for proxy creation and execution.

**Account Features**:

- Function execution with validation
- Meta-transaction support
- Adapter integration
- Upgrade functionality

**Factory Features**:

- Single account per user enforcement
- Version management
- Account validation

### 🪙 [IMagniBTC](./interface-reference.md#imagni-btc)

Debt token interface with controlled minting/burning functionality.

**Key Functions**:

- Restricted minting (`mint` - cauldrons only)
- Public burning (`burn`, `burnFrom`)
- Standard ERC20 functionality

### 🔐 [ICallPolicy](./interface-reference.md#icallpolicy)

Access control interface for function whitelisting and validation.

**Validation Levels**:

- `NONE` (0): Function not allowed
- `BASIC` (1): Function allowed without checks
- `CHECK_SOLVENCY` (2): Function allowed with solvency verification

## Market Interfaces

### 🏦 [ICauldron](./interface-reference.md#icauldron)

Core lending market interface defining borrowing and collateral management.

**Core Operations**:

- Collateral management (`addCollateral`, `removeCollateral`)
- Borrowing operations (`borrow`, `repay`)
- Liquidation functionality
- Solvency checks

### ⚡ [IStrategy](./interface-reference.md#istrategy) & [IAdapter](./interface-reference.md#iadapter)

Yield strategy interfaces for external protocol integration.

**Adapter Functions**:

- Asset deployment (`deposit`)
- Asset withdrawal (`redeem`)
- Share calculations (`convertToAssets`, `convertToShares`)
- Balance queries (`sharesOf`, `totals`)

**Strategy Integration**:

- Standardized interface for different yield sources
- Support for ERC4626, simple staking, and custom strategies

### 🔮 [IOracle](./interface-reference.md#ioracle)

Price feed interface for liquidation and valuation.

**Functions**:

- Price queries (`get`, `peek`)
- Data validation
- Oracle data management

## Integration Patterns

### Interface Composition

```typescript
// Complete cauldron integration
interface FullCauldronIntegration {
  registry: IRegistry;
  cauldron: ICauldron;
  adapter: IAdapter;
  oracle: IOracle;
  mbtc: IMagniBTC;
}
```

### Account System Integration

```typescript
// Account system composition
interface AccountSystemIntegration {
  factory: IAccountFactory;
  account: IAccount;
  callPolicy: ICallPolicy;
  registry: IRegistry;
}
```

### Usage Examples

**Registry-based Contract Discovery**:

```typescript
// Get all cauldrons for a strategy
const cauldrons = await registry.getCauldrons(strategyAddress);

// Validate contract authorization
const isAuthorized = await registry.isCauldron(cauldronAddress);
```

**Account Interaction Pattern**:

```typescript
// Create user account
const account = await accountFactory.createAccount(userAddress);

// Execute validated function
await account.execute(targetContract, 0, calldata);
```

**Cauldron Lending Flow**:

```typescript
// Add collateral through account
await account.execute(
  cauldron.address,
  0,
  cauldron.interface.encodeFunctionData("addCollateral", [amount]),
);

// Borrow against collateral
await account.execute(
  cauldron.address,
  0,
  cauldron.interface.encodeFunctionData("borrow", [borrowAmount]),
);
```

## Interface Evolution

### Version Compatibility

- Interfaces maintain backwards compatibility where possible
- New functions are added with default implementations
- Breaking changes require new interface versions

### Extension Patterns

- Interfaces can be extended for additional functionality
- Implementation contracts can support multiple interface versions
- Optional functionality indicated through capability flags

### Testing Interfaces

- Mock implementations available for all interfaces
- Interface compliance testing utilities
- Integration test patterns for multi-interface scenarios

---

_For detailed function specifications and parameters, see the [Interface Reference](./interface-reference.md) documentation._
