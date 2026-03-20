# Magni Finance Smart Contract Architecture

- [Overview](#overview)
- [Core Architecture Principles](#core-architecture-principles)
  - [🔒 Risk Isolation](#-risk-isolation)
  - [🏗️ Modular Design](#️-modular-design)
  - [⚡ Capital Efficiency](#-capital-efficiency)
- [System Architecture Diagram](#system-architecture-diagram)
  - [High-Level Overview](#high-level-overview)
- [Component Architecture Details](#component-architecture-details)
  - [Account System Architecture](#account-system-architecture)
  - [Cauldron Lending Architecture](#cauldron-lending-architecture)
- [Strategy Integration Patterns](#strategy-integration-patterns)
  - [ERC4626 Integration](#erc4626-integration)
  - [Strategy Types](#strategy-types)
- [Core Contract Relationships](#core-contract-relationships)
  - [Registry System](#registry-system)
- [Access Control \& Security Model](#access-control--security-model)
  - [Call Policy System](#call-policy-system)
  - [Security Layers](#security-layers)
- [Interest Rate \& Liquidation Models](#interest-rate--liquidation-models)
  - [Interest Accrual Mechanism](#interest-accrual-mechanism)
  - [Liquidation Flow](#liquidation-flow)
- [Key Differences from Abracadabra](#key-differences-from-abracadabra)
- [Development Integration Points](#development-integration-points)
  - [Frontend Integration](#frontend-integration)
  - [TypeChain Integration](#typechain-integration)
  - [Testing Integration](#testing-integration)
- [Configuration Parameters](#configuration-parameters)
  - [Cauldron Parameters](#cauldron-parameters)
  - [System Constants](#system-constants)
  - [Network Deployment](#network-deployment)
- [Upgrade Patterns](#upgrade-patterns)
  - [Account System Upgrades](#account-system-upgrades)
  - [Registry Upgrades](#registry-upgrades)
  - [Cauldron Upgrades](#cauldron-upgrades)

## Overview

Magni Finance is a DeFi lending protocol built on a **Cauldron-based architecture** derived from Abracadabra Money. The system enables users to deposit collateral and borrow MagniBTC (mBTC) tokens through isolated lending markets called "Cauldrons."

**Version**: Solidity 0.8.23
**Last Updated**: December 2024

## Core Architecture Principles

### 🔒 Risk Isolation

Each Cauldron operates as an independent lending market with its own risk parameters, preventing contagion between different collateral types.

### 🏗️ Modular Design

The protocol uses a modular architecture allowing for:

- Easy addition of new collateral types
- Pluggable yield strategies
- Upgradeable account logic
- Customizable access controls

### ⚡ Capital Efficiency

Collateral deposited in Cauldrons is actively deployed to yield-generating strategies, maximizing capital efficiency for users.

## System Architecture Diagram

### High-Level Overview

```mermaid
graph TB
    subgraph "Core Infrastructure"
        Registry[Registry Contract]
        MagniBTC[MagniBTC Token]
        AccountFactory[Account Factory]
        CallPolicy[Call Policy/Whitelist]
    end

    subgraph "User Layer"
        User[User EOA]
        Account[User Account Proxy]
    end

    subgraph "Lending Markets"
        Cauldron1[ETH Cauldron]
        Cauldron2[WBTC Cauldron]
        CauldronN[... Other Cauldrons]
    end

    subgraph "Strategy Layer"
        ERC4626Strategy[ERC4626 Strategy]
        SimpleStrategy[Simple Strategy]
        SmartChefStrategy[Smart Chef Strategy]
    end

    subgraph "Adapter Layer"
        ERC4626Adapter[ERC4626 Adapter]
        SimpleAdapter[Simple Adapter]
        SmartChefAdapter[Smart Chef Adapter]
    end

    subgraph "External Protocols"
        Vault[External Vault/Protocol]
        Farm[Yield Farm]
        LP[Liquidity Pool]
    end

    subgraph "Oracle System"
        Oracle[Price Oracle]
        ChainlinkFeed[Chainlink Price Feed]
    end

    User --> Account
    Account --> Cauldron1
    Account --> Cauldron2
    Account --> CauldronN

    Registry --> AccountFactory
    Registry --> MagniBTC
    Registry --> CallPolicy
    Registry -.-> Cauldron1
    Registry -.-> Cauldron2
    Registry -.-> CauldronN

    Cauldron1 --> ERC4626Strategy
    Cauldron2 --> SimpleStrategy
    CauldronN --> SmartChefStrategy

    ERC4626Strategy --> ERC4626Adapter
    SimpleStrategy --> SimpleAdapter
    SmartChefStrategy --> SmartChefAdapter

    ERC4626Adapter --> Vault
    SimpleAdapter --> Farm
    SmartChefAdapter --> LP

    Cauldron1 --> Oracle
    Oracle --> ChainlinkFeed

    Cauldron1 --> MagniBTC
    Cauldron2 --> MagniBTC
    CauldronN --> MagniBTC
```

## Component Architecture Details

### Account System Architecture

The account system provides secure, upgradeable user interaction through smart contract proxies:

```mermaid
graph TB
    subgraph "Account Abstraction Layer"
        EOA[User EOA]
        AccountFactory[Account Factory]
        AccountProxy[Account Proxy]
        AccountImpl[Account Implementation]
    end

    subgraph "Access Control"
        CallPolicy[Call Policy Contract]
        Whitelist[Function Whitelist]
    end

    subgraph "Cauldron Integration"
        Cauldron[Cauldron Contract]
        Strategy[Strategy Contract]
        Collateral[Collateral Token]
    end

    EOA -->|"creates account"| AccountFactory
    AccountFactory -->|"creates proxy"| AccountProxy
    AccountProxy -->|"delegates to"| AccountImpl

    AccountProxy -->|"interacts with"| Cauldron
    CallPolicy -->|"validates calls"| AccountProxy
    CallPolicy --> Whitelist

    Cauldron -->|"manages"| Collateral
    Cauldron -->|"deposits to"| Strategy

    style AccountProxy fill:#e1f5fe
    style CallPolicy fill:#fff3e0
    style Cauldron fill:#f3e5f5
```

**Key Features**:

- **Proxy Pattern**: Minimal proxies point to upgradeable implementations
- **EIP-712 Support**: Meta-transaction capabilities for gasless operations
- **Call Validation**: All external calls are validated through CallPolicy
- **WETH Integration**: Automatic ETH wrapping for seamless UX

### Cauldron Lending Architecture

Each Cauldron operates as an isolated lending market with integrated yield generation:

```mermaid
sequenceDiagram
    participant User
    participant Account
    participant Cauldron
    participant Strategy
    participant MagniBTC
    participant Oracle

    Note over User,Oracle: Deposit Collateral & Borrow Flow

    User->>Account: Deposit collateral
    Account->>Cauldron: addCollateral()
    Cauldron->>Strategy: Deposit collateral to strategy
    Strategy-->>Cauldron: Return strategy shares

    User->>Account: Request borrow
    Account->>Cauldron: borrow()
    Cauldron->>Oracle: Get price data
    Oracle-->>Cauldron: Return exchange rate
    Cauldron->>Cauldron: Check collateralization
    Cauldron->>MagniBTC: mint(user, amount)
    MagniBTC-->>User: Transfer mBTC tokens

    Note over User,Oracle: Repay & Withdraw Flow

    User->>Account: Repay debt
    Account->>Cauldron: repay()
    Cauldron->>MagniBTC: burnFrom(user, amount)

    User->>Account: Withdraw collateral
    Account->>Cauldron: removeCollateral()
    Cauldron->>Strategy: Withdraw from strategy
    Strategy-->>User: Return collateral tokens
```

## Strategy Integration Patterns

Magni Finance supports multiple strategy types through a flexible adapter pattern:

### ERC4626 Integration

```mermaid
graph LR
    subgraph "Cauldron Layer"
        Cauldron[Cauldron Contract]
        CollateralToken[Collateral Token]
    end

    subgraph "Strategy Layer"
        Strategy[ERC4626 Strategy]
        Adapter[ERC4626 Adapter]
    end

    subgraph "External Protocol"
        Vault[ERC4626 Vault]
        YieldSource[Yield Generating Protocol]
    end

    Cauldron -->|"deposits collateral"| Strategy
    Strategy -->|"implements"| Adapter
    Adapter -->|"deposits to"| Vault
    Vault -->|"generates yield"| YieldSource

    CollateralToken -.->|"flows through"| Cauldron
    Cauldron -.->|"tracks shares"| Strategy
    Strategy -.->|"earns yield"| Vault
```

### Strategy Types

| Strategy Type | Purpose | Use Case | Example |
| --- | --- | --- | --- |
| **ERC4626** | Standard vault integration | Yield protocols following ERC4626 | Yearn vaults, AAVE v3 |
| **Simple** | Basic token farming | Single-token staking rewards | Token staking contracts |
| **Smart Chef** | PancakeSwap integration | LP token farming | PancakeSwap pools |

## Core Contract Relationships

### Registry System

The Registry serves as the central coordination point for all protocol components:

```mermaid
graph TB
    subgraph "Registry Functions"
        Registry[Registry Contract]
        CauldronValidation[isCauldron mapping]
        AdapterValidation[isAdapter mapping]
        AdapterMapping[adapterToCauldron mapping]
        StrategyMapping[strategyToCauldrons linked list]
    end

    subgraph "Managed Contracts"
        AccountFactory[Account Factory]
        CallPolicy[Call Policy]
        MagniBTC[MagniBTC Token]
        Cauldron[Cauldron Contracts]
        Adapter[Strategy Adapters]
    end

    Registry --> CauldronValidation
    Registry --> AdapterValidation
    Registry --> AdapterMapping
    Registry --> StrategyMapping

    Registry -.-> AccountFactory
    Registry -.-> CallPolicy
    Registry -.-> MagniBTC
    Registry -.-> Cauldron
    Registry -.-> Adapter
```

**Key Registry Functions**:

- `updateCauldron(address, bool)` - Add/remove cauldrons from the protocol
- `getCauldrons(address)` - Get all cauldrons for a strategy or the single cauldron for an adapter
- `updateAdapter(address, address)` - Update adapter addresses (called by cauldrons)

## Access Control & Security Model

### Call Policy System

The CallPolicy contract provides comprehensive access control for account interactions:

```mermaid
graph TB
    subgraph "Access Control Layer"
        CallPolicy[Call Policy Contract]
        Whitelist[Function Whitelist]
        SolvencyCheck[Solvency Check System]
    end

    subgraph "User Actions"
        Account[User Account]
        External[External Contract Call]
    end

    subgraph "Validation Rules"
        FunctionSig[Function Signature Check]
        TargetAddr[Target Address Check]
        ParamValid[Parameter Validation]
        PostCheck[Post-Execution Checks]
    end

    Account -->|"request call"| CallPolicy
    CallPolicy --> FunctionSig
    CallPolicy --> TargetAddr
    CallPolicy --> ParamValid

    FunctionSig --> Whitelist
    External --> PostCheck
    PostCheck --> SolvencyCheck

    CallPolicy -->|"approve/deny"| External

    style CallPolicy fill:#ffebee
    style Whitelist fill:#e8f5e8
    style SolvencyCheck fill:#fff3e0
```

### Security Layers

1. **Function Whitelisting**: Only approved function signatures can be called
2. **Target Validation**: Prevent calls to malicious or unauthorized contracts
3. **Parameter Validation**: Validate call parameters for safety and correctness
4. **Solvency Checks**: Ensure account remains solvent after operations
5. **Reentrancy Protection**: All external calls protected with reentrancy guards

## Interest Rate & Liquidation Models

### Interest Accrual Mechanism

```mermaid
graph LR
    subgraph "Interest Calculation"
        LastAccrual[Last Accrual Time]
        CurrentTime[Current Block Time]
        InterestRate[Interest Per Second]
        ElapsedTime[Elapsed Time]
    end

    subgraph "Debt Update"
        TotalBorrow[Total Borrow Amount]
        AccruedInterest[Accrued Interest]
        NewTotalBorrow[Updated Total Borrow]
    end

    subgraph "Fee Collection"
        ProtocolFee[Protocol Fee Share]
        FeeTo[Fee Recipient]
        FeeAmount[Fee Amount]
    end

    CurrentTime --> ElapsedTime
    LastAccrual --> ElapsedTime
    ElapsedTime --> AccruedInterest
    InterestRate --> AccruedInterest

    TotalBorrow --> NewTotalBorrow
    AccruedInterest --> NewTotalBorrow
    AccruedInterest --> FeeAmount
    ProtocolFee --> FeeAmount
    FeeAmount --> FeeTo
```

### Liquidation Flow

```mermaid
sequenceDiagram
    participant Liquidator
    participant Cauldron
    participant Oracle
    participant Strategy
    participant MagniBTC
    participant Swapper

    Note over Liquidator,Swapper: Liquidation Process

    Liquidator->>Cauldron: liquidate(user, maxBorrow, swapper)
    Cauldron->>Oracle: Get current price
    Oracle-->>Cauldron: Return exchange rate
    Cauldron->>Cauldron: Check if liquidatable

    Cauldron->>Strategy: Withdraw collateral
    Strategy-->>Cauldron: Return collateral tokens

    Cauldron->>Swapper: Exchange collateral for mBTC
    Swapper-->>Cauldron: Return mBTC tokens

    Cauldron->>MagniBTC: burn(repayAmount)
    Cauldron->>Liquidator: Transfer remaining collateral

    Note over Liquidator,Swapper: Liquidation bonus paid to liquidator
```

## Key Differences from Abracadabra

Magni Finance implements several key innovations over the original Abracadabra architecture:

| Feature | Abracadabra | Magni Finance |
| --- | --- | --- |
| **Asset Management** | BentoBox vault system | Direct ERC4626 integration |
| **Debt Tracking** | BentoBox shares | `mBTC.balanceOf()` |
| **Collateral Shares** | BentoBox shares | `userCollateralShare()` mapping |
| **Account System** | Direct EOA interaction | Smart contract account proxies |
| **Strategy Types** | Limited BentoBox strategies | Multiple adapter patterns |
| **Access Control** | Basic modifiers | Comprehensive CallPolicy system |
| **Upgradeability** | Limited upgrade paths | Modular upgrade architecture |

## Development Integration Points

### Frontend Integration

**Key Contract Interactions**:

1. **Account Management**:
   - `AccountFactory.createAccount()` - Create user account proxy
   - `Account.owner()` - Get account owner
2. **Collateral Operations**:
   - `Account.addCollateral()` - Add collateral to cauldron
   - `Account.removeCollateral()` - Withdraw collateral
3. **Borrowing Operations**:
   - `Account.borrow()` - Borrow mBTC against collateral
   - `Account.repay()` - Repay mBTC debt
4. **Strategy Interaction**:
   - `Strategy.strategyTotals()` - Get total assets and shares
   - `Strategy.convertToAssets()` - Calculate asset values

### TypeChain Integration

**Generated Types Location**: `packages/typechain/src/contracts/`

**Key Type Exports**:

- `Cauldron`, `CauldronBase` - Core lending functionality
- `Account`, `AccountFactory` - User account system
- `Registry` - Protocol registry
- `MagniBTC` - Debt token contract
- `ERC4626Adapter`, `SimpleAdapter`, `SmartChefAdapter` - Strategy adapters

### Testing Integration

**Example Test Pattern**:

```typescript
// Contract deployment and initialization
const registry = await deployRegistry();
const accountFactory = await deployAccountFactory(registry);
const magniBTC = await deployMagniBTC();
const cauldron = await deployCauldron(magniBTC, collateral, strategy);

// Register contracts
await registry.setMagniBTC(magniBTC.target);
await registry.updateCauldron(cauldron.target, true);

// User account creation and interaction
const account = await accountFactory.createAccount(user.address);
await account.addCollateral(amount);
await account.borrow(borrowAmount);

// Verify state
expect(await cauldron.userCollateralShare(account.target)).to.equal(
  expectedShares,
);
expect(await magniBTC.balanceOf(user.address)).to.equal(borrowAmount);
```

## Configuration Parameters

### Cauldron Parameters

| Parameter | Description | Typical Range | Precision |
| --- | --- | --- | --- |
| `INTEREST_PER_SECOND` | Annual interest rate in per-second format | 1-10% APR | 1e18 |
| `LIQUIDATION_MULTIPLIER` | Liquidation bonus multiplier | 105-110% | 1e5 |
| `COLLATERIZATION_RATE` | Minimum collateral ratio | 120-150% | 1e5 |
| `BORROW_OPENING_FEE` | One-time borrowing fee | 0.5-1% | 1e5 |

### System Constants

```solidity
uint64 internal constant ONE_PERCENT_RATE = 317097920;
uint256 internal constant EXCHANGE_RATE_PRECISION = 1e18;
uint256 internal constant LIQUIDATION_MULTIPLIER_PRECISION = 1e5;
uint256 internal constant BORROW_OPENING_FEE_PRECISION = 1e5;
```

### Network Deployment

**Contract Addresses**: Stored in `packages/deployment/data/`
**Network Configuration**: Defined in `packages/common/src/network-utils.ts`

## Upgrade Patterns

### Account System Upgrades

- Beacon proxy pattern allows seamless implementation updates
- Version management through `ACCOUNT_VERSION_SLOT`
- Backwards compatibility maintained through interface stability

### Registry Upgrades

- OpenZeppelin upgradeable patterns
- Owner-controlled upgrade process
- State migration handling for contract additions/removals

### Cauldron Upgrades

- Individual cauldron upgrades through proxy patterns
- Strategy adapter updates via `Registry.updateAdapter()`
- Parameter updates through governance functions

This architecture provides a secure, modular, and upgradeable lending protocol with isolated risk per collateral type and integrated yield generation through external strategies.

---

_For specific contract implementations, see the [Core Contracts](../core-contracts/) and [Lending Markets](../lending-markets/) documentation sections._
