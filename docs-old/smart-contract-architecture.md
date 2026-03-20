# Magni Finance Smart Contract Architecture Guide

## Overview

Magni Finance is a DeFi lending protocol built on a **Cauldron-based architecture** derived from Abracadabra Money. The system enables users to deposit collateral and borrow MagniBTC (mBTC) tokens through isolated lending markets called "Cauldrons."

## Core Architecture Diagram

### System Overview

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

    subgraph "Vault Integration"
        Strategy[ERC4626 Strategy]
        Adapter[Strategy Adapter]
        Vault[External Vault/Protocol]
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

    Cauldron1 --> Strategy
    Cauldron2 --> Strategy
    Strategy --> Adapter
    Adapter --> Vault

    Cauldron1 --> Oracle
    Oracle --> ChainlinkFeed

    Cauldron1 --> MagniBTC
    Cauldron2 --> MagniBTC
```

### Account System Architecture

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

### Cauldron Lending Flow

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

## Contract Relationships

### Core Contracts

#### 1. Registry Contract

**Purpose**: Central registry managing all protocol contracts and relationships

**Key Functions**:

- `isCauldron(address)` - Validates cauldron contracts
- `isAdapter(address)` - Validates strategy adapters
- `adapterToCauldron(address)` - Maps adapters to their cauldrons
- `strategyToCauldrons(address, address)` - Linked list of cauldrons per strategy

#### 2. Account System

**Purpose**: User account abstraction with proxy pattern

**Components**:

- **AccountFactory**: Creates and manages user account proxies
- **Account**: Implementation contract with lending functionality
- **AccountProxy**: Minimal proxy pointing to Account implementation

**Key Features**:

- EIP-712 signature support for meta-transactions
- Call validation through CallPolicy integration
- Automatic WETH wrapping for ETH deposits

#### 3. Cauldron Contracts

**Purpose**: Isolated lending markets for specific collateral types

**Key Features**:

- Interest accrual using Boring Math rebase library
- Collateral management through ERC4626-style vaults
- Oracle-based price feeds for liquidations
- Borrowing limits and fee collection

**Differences from Abracadabra**:

- Direct ERC4626 vault integration (no BentoBox)
- Uses `mBTC.balanceOf()` for debt tracking
- Implements `userCollateralShare()` for collateral shares

#### 4. MagniBTC Token

**Purpose**: Primary debt token of the protocol

**Key Features**:

- ERC20 with mint/burn functionality
- Only Cauldron contracts can mint tokens
- Registry-based access control

## Strategy Integration

### ERC4626 Vault Integration

```mermaid
graph LR
    subgraph "Cauldron Layer"
        Cauldron[Cauldron Contract]
        CollateralToken[Collateral Token]
    end

    subgraph "Strategy Layer"
        Strategy[Strategy Contract]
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

### Strategy Functions

**Core Operations**:

- `deposit(uint256 assets)` - Deposit collateral into strategy
- `withdraw(uint256 assets)` - Withdraw collateral from strategy
- `convertToShares(uint256 assets)` - Convert assets to strategy shares
- `convertToAssets(uint256 shares)` - Convert shares to underlying assets
- `strategyTotals()` - Get total assets and shares in strategy

## Access Control & Security

### Call Policy System

```mermaid
graph TB
    subgraph "Access Control Layer"
        CallPolicy[Call Policy Contract]
        Whitelist[Function Whitelist]
        Blacklist[Address Blacklist]
    end

    subgraph "User Actions"
        Account[User Account]
        External[External Contract Call]
    end

    subgraph "Validation Rules"
        FunctionSig[Function Signature Check]
        TargetAddr[Target Address Check]
        ParamValid[Parameter Validation]
    end

    Account -->|"request call"| CallPolicy
    CallPolicy --> FunctionSig
    CallPolicy --> TargetAddr
    CallPolicy --> ParamValid

    FunctionSig --> Whitelist
    TargetAddr --> Blacklist

    CallPolicy -->|"approve/deny"| External

    style CallPolicy fill:#ffebee
    style Whitelist fill:#e8f5e8
    style Blacklist fill:#fff3e0
```

### Security Features

1. **Function Whitelisting**: Only approved function signatures can be called
2. **Address Blacklisting**: Prevent calls to malicious contracts
3. **Parameter Validation**: Validate call parameters for safety
4. **Proxy Pattern**: Upgradeable account implementations
5. **Access Modifiers**: Registry-based contract validation

## Interest Rate Model

### Accrual Mechanism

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

## Liquidation System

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

## Development Integration Points

### Frontend Integration

**Key Contract Interactions**:

1. **Account Creation**: `AccountFactory.createAccount()`
2. **Collateral Operations**: `Account.addCollateral()`, `Account.removeCollateral()`
3. **Borrowing**: `Account.borrow()`, `Account.repay()`
4. **Strategy Interaction**: View functions for APY and total deposits

### TypeChain Integration

**Generated Types Location**: `packages/typechain/src/contracts/`

**Key Type Exports**:

- `Cauldron`, `CauldronBase` - Core lending functionality
- `Account`, `AccountFactory` - User account system
- `Registry` - Protocol registry
- `MagniBTC` - Debt token contract
- Strategy and adapter interfaces

### Testing Patterns

**Test Structure**:

```typescript
// Contract deployment and initialization
const registry = await deployRegistry();
const accountFactory = await deployAccountFactory(registry);
const cauldron = await deployCauldron(mbtc, collateral, strategy);

// User account creation and interaction
const account = await accountFactory.createAccount(user.address);
await account.addCollateral(amount);
await account.borrow(borrowAmount);
```

## Configuration & Parameters

### Cauldron Parameters

| Parameter                | Description                               | Typical Value |
| ------------------------ | ----------------------------------------- | ------------- |
| `INTEREST_PER_SECOND`    | Annual interest rate in per-second format | 1-10% APR     |
| `LIQUIDATION_MULTIPLIER` | Liquidation bonus multiplier              | 105-110%      |
| `COLLATERIZATION_RATE`   | Minimum collateral ratio                  | 120-150%      |
| `BORROW_OPENING_FEE`     | One-time borrowing fee                    | 0.5-1%        |

### Network Deployment

**Contract Addresses**: Stored in `packages/deployment/data/` **Network Configuration**: Defined in `packages/common/src/network-utils.ts`

This architecture provides a secure, modular, and upgradeable lending protocol with isolated risk per collateral type and integrated yield generation through external strategies.
