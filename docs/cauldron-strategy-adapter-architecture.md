# Cauldron, Strategy, and Adapter Architecture

- [Executive Summary](#executive-summary)
- [Architecture Overview](#architecture-overview)
- [Core Operations](#core-operations)
  - [Collateral Deposit Flow](#collateral-deposit-flow)
  - [Borrowing Flow](#borrowing-flow)
  - [Collateral Withdrawal Flow](#collateral-withdrawal-flow)
- [Component Details](#component-details)
  - [Account System](#account-system)
  - [Adapter Pattern](#adapter-pattern)
  - [Cauldron System](#cauldron-system)
  - [Strategy Integration](#strategy-integration)
  - [Registry Management](#registry-management)
- [Technical Interfaces](#technical-interfaces)
  - [IAdapter Interface](#iadapter-interface)
  - [ICauldron Interface](#icauldron-interface)
- [Implementation Guide](#implementation-guide)
  - [Creating a New Lending Market](#creating-a-new-lending-market)
  - [User Interaction Examples](#user-interaction-examples)
- [Security Architecture](#security-architecture)
  - [Trust Model](#trust-model)
  - [Access Control](#access-control)
  - [Economic Security](#economic-security)
- [Design Benefits](#design-benefits)
  - [1. Security through Isolation](#1-security-through-isolation)
  - [2. Delegatecall Efficiency](#2-delegatecall-efficiency)
  - [3. Flexible Integration](#3-flexible-integration)
  - [4. Atomic Operations](#4-atomic-operations)
  - [5. Solvency Protection](#5-solvency-protection)
  - [6. Composability](#6-composability)

## Executive Summary

The Magni Finance protocol employs a sophisticated architecture for managing collateral and yield generation:

- **Accounts**: User proxy contracts that hold shares of strategies and execute operations via delegatecall to Adapters
- **Adapters**: Delegatecall target contracts that bridge Accounts with external yield protocols
- **Strategies**: External yield-generating protocols (ERC4626 vaults, SmartChef pools, etc.)
- **Cauldrons**: Lending pools that manage borrowing, debt, and solvency checks
- **Registry**: Central contract managing relationships and validating components

Key architectural pattern:

- Users interact with their Account contracts for deposits/withdrawals
- Accounts use delegatecall to execute Adapter functions to deposit and redeem
- Cauldrons handle borrowing operations and enforce solvency requirements
- Registry provides component discovery and validation

## Architecture Overview

```mermaid
flowchart TB
    subgraph MagniFinance[" Magni Finance "]
      subgraph UserLayer[" User Account Layer "]
          User[User EOA]
          Account[User Account Proxy]
      end

      subgraph LendingLayer[" Lending Layer "]
          Cauldron[Cauldron Contract]
      end

      subgraph AdapterLayer[" Adapter Layer "]
          Adapter[Adapter Contract]
      end

      Registry["Registry Contract"]
    end

    subgraph ExternalProtocol[" External Protocol "]
        Strategy[Strategy Contract<br>e.g., ERC4626 Vault, SmartChef]

    end

    User -->|"(1) Transfer collateral"| Account
    Account -.->|"(2) Delegatecall deposit()"| Adapter
    Adapter -->|"(3) Deposit to vault"| Strategy
    Strategy -->|"(4) Mint shares"| Account
    Strategy -->|"Generates yield"| Strategy

    User -->|"(5) Request borrow"| Cauldron
    Cauldron -.->|"(6) Verify collateral ratio"| Account
    Cauldron -->|"(7) Mint mBTC"| User


    Registry -.-|"Validate"| Cauldron
    Registry -.-|"Validate"| Adapter


    style Cauldron fill:#e1f5fe
    style Registry fill:#a3a5fe
    style Adapter fill:#fff3e0
    style Strategy fill:#f24525
```

## Core Operations

### Collateral Deposit Flow

Users deposit collateral through their Account contract, which delegatecalls to the Adapter for strategy interaction:

```mermaid
sequenceDiagram
    participant User
    participant Account
    participant Adapter
    participant Strategy
    participant Asset as Collateral Token

    User->>Asset: approve(Account, amount)
    User->>Account: deposit(amount)

    Note over Account,Adapter: Account delegatecalls to Adapter.deposit()
    Account-->>Adapter: delegatecall deposit(assets, Account)
    Note over Adapter: Executes in Account's context
    Adapter->>Asset: transferFrom(User to Account)
    Adapter->>Asset: approve(Strategy, amount)
    Adapter->>Strategy: deposit(assets, Account)
    Strategy->>Strategy: mint shares for Account
    Strategy-->>Adapter: return shares amount

    Note over User,Account: Result: User's collateral ↓, Account's shares ↑
```

**Key Points:**

- Direct interaction between User and Account (no Cauldron involvement)
- Adapter executes in Account's context via delegatecall
- Collateral flows: User → Account → Strategy
- Shares are minted to the Account address

### Borrowing Flow

Users borrow mBTC directly from Cauldrons, which verify collateralization through Adapters:

```mermaid
sequenceDiagram
    participant User
    participant Account
    participant Cauldron
    participant Adapter
    participant MagniBTC
    participant Oracle

    User->>Cauldron: borrow(amount)

    Note over Cauldron: Check Account's collateralization
    Cauldron->>Adapter: sharesOf(Account)
    Adapter-->>Cauldron: Account's share balance
    Cauldron->>Adapter: convertToAssets(shares)
    Adapter-->>Cauldron: collateral value in assets

    Cauldron->>Oracle: getExchangeRate()
    Oracle-->>Cauldron: price data (collateral/mBTC)

    Cauldron->>Cauldron: Calculate solvency ratio
    alt Is Solvent (collateral value > required)
        Cauldron->>MagniBTC: mint(User, amount)
        MagniBTC-->>User: transfer mBTC tokens
        Cauldron->>Cauldron: Update userBorrowPart[Account]
    else Not Solvent
        Cauldron-->>User: Revert "user insolvent"
    end
```

**Key Points:**

- Direct interaction between User and Cauldron
- Cauldron queries Account's collateral value through Adapter
- Oracle provides price data for collateralization calculation
- Debt is tracked against the Account address

### Collateral Withdrawal Flow

Withdrawals require solvency checks across all related Cauldrons:

```mermaid
sequenceDiagram
    participant User
    participant Account
    participant Registry
    participant Cauldron
    participant Adapter
    participant Strategy
    participant Asset as Collateral Token

    User->>Account: redeem(shares, recipient)

    Note over Account,Adapter: Account delegatecalls to Adapter.redeem()
    Account-->>Adapter: delegatecall redeem(shares, recipient, Account)
    Note over Adapter: Executes in Account's context
    Adapter->>Strategy: redeem(shares, recipient, Account)
    Strategy->>Strategy: burn Account's shares
    Strategy->>Asset: transfer(Account, assets)
    Note over Account: Account now holds the redeemed collateral

    Note over Account,Registry: Get related cauldrons for solvency check
    Account->>Registry: getCauldrons(strategy)
    Registry-->>Account: list of related cauldrons

    loop For each cauldron
        Account->>Cauldron: isSolvent(Account)
        Cauldron->>Adapter: sharesOf(Account)
        Adapter-->>Cauldron: remaining shares
        Cauldron->>Adapter: convertToAssets(shares)
        Adapter-->>Cauldron: collateral value
        Cauldron->>Cauldron: Calculate solvency ratio
        Cauldron-->>Account: solvency result
    end

    alt All cauldrons report solvent
        Account->>Asset: transfer(recipient, assets)
        Asset-->>User: receive collateral tokens
        Note over User,Account: Success: Account's shares ↓, User's collateral ↑
    else Any cauldron reports insolvent
        Account-->>User: Revert "withdrawal would make position insolvent"
        Note over Account: Transaction reverts, state unchanged
    end
```

**Key Points:**

- Redemption happens first (optimistically)
- Account queries Registry for all related Cauldrons
- Solvency must be maintained across ALL Cauldrons
- Entire operation is atomic - reverts if any check fails

## Component Details

### Account System

The Account is a user's proxy contract that:

- Holds collateral and strategy shares on behalf of the user
- Executes operations through delegatecall to Adapters
- Enforces solvency checks before allowing withdrawals
- Provides isolation between users

**Key Characteristics:**

- One Account per user (created via AccountFactory)
- All user assets are held by their Account contract
- Delegatecall pattern enables code reuse without deployment cost

### Adapter Pattern

Adapters serve as delegatecall libraries that:

- Bridge Account contracts with external yield protocols
- Execute in the Account's context when called via delegatecall
- Provide standardized interface (IAdapter) for diverse strategies
- Handle protocol-specific integration logic

```solidity
// When Account delegatecalls to Adapter:
// - msg.sender remains the Account
// - 'this' refers to the Account (not Adapter)
// - Storage modifications affect Account's state
```

**Key Characteristics:**

- **Delegatecall Target**: Functions as library code for Accounts
- **Context Preservation**: Runs with Account's storage and permissions
- **Protocol Agnostic**: Can wrap any yield protocol with standard interface
- **One-to-One with Cauldron**: Each Cauldron has exactly one Adapter

### Cauldron System

Cauldrons are isolated lending pools that:

- Manage borrowing and debt for specific collateral types
- Query Adapters for collateral valuations
- Enforce collateralization ratios through Oracle price feeds
- Track interest accrual and fees

```solidity
// CauldronBase.sol - Key storage
IAdapter public override adapter;  // Single adapter per cauldron

// Key operations:
// 1. Borrowing - mint mBTC against collateral value
// 2. Repayment - burn mBTC to reduce debt
// 3. Liquidation - seize collateral from undercollateralized positions
// 4. Solvency checks - verify positions remain healthy
```

**Key Characteristics:**

- **Risk Isolation**: Each collateral type has its own Cauldron
- **Oracle Integration**: Real-time price feeds for collateral valuation
- **Interest Accrual**: Time-based interest using per-second rates
- **Liquidation System**: Automated liquidation for unhealthy positions

### Strategy Integration

Strategies are external yield-generating protocols:

- ERC4626 vaults (Yearn, Aave, etc.)
- SmartChef pools (PancakeSwap farming)
- Custom yield strategies

```solidity
// Example: ERC4626 Strategy
contract Strategy is ERC4626 {
    // Standard functions:
    // - deposit(assets, receiver) → shares
    // - redeem(shares, receiver, owner) → assets
    // - convertToShares(assets) → shares
    // - convertToAssets(shares) → assets
}
```

**Key Characteristics:**

- **External Control**: Operated by third-party protocols
- **Share-Based**: Issues shares representing proportional ownership
- **Yield Generation**: Manages actual yield strategies independently
- **Protocol Diversity**: Any yield source with standardized interface

### Registry Management

The Registry serves as the central coordination point:

- Validates all protocol components (Cauldrons, Adapters)
- Maps relationships between contracts
- Provides discovery mechanisms for solvency checks
- Manages protocol upgrades and migrations

```solidity
// Registry.sol - Key mappings
mapping(address => bool) public isAdapter;           // Validates adapters
mapping(address => address) public adapterToCauldron; // Maps adapter to its cauldron
mapping(address => address) public strategyToCauldrons; // Linked list of cauldrons per strategy

// Discovery function for solvency checks
function getCauldrons(address target) external view returns (address[] memory);
```

## Technical Interfaces

### IAdapter Interface

```solidity
interface IAdapter {
    // Core operations (executed via delegatecall)
    function deposit(uint256 assets_, address recipient_) external returns (uint256 shares);
    function redeem(uint256 shares_, address recipient_, address owner_) external returns (uint256 assets);

    // Share queries (can be called directly)
    function sharesOf(address account) external view returns (uint256);
    function canTransferShare() external view returns (bool);

    // Conversions
    function convertToAssets(uint256 shares) external view returns (uint256);
    function convertToShares(uint256 assets) external view returns (uint256);

    // Totals (replacing BentoBox)
    function totals() external view returns (Rebase memory);
}
```

### ICauldron Interface

```solidity
interface ICauldron {
    // Adapter reference
    function adapter() external view returns (IAdapter);
    function strategy() external view returns (IStrategy);

    // Collateral tracking
    function userCollateralShare() external view returns (uint256);
    function totalCollateralShare() external view returns (uint256);

    // Borrowing operations
    function borrow(uint256 amount) external returns (uint256);
    function repay(uint256 amount) external returns (uint256);

    // Solvency checks
    function isSolvent(address account) external view returns (bool);
}
```

## Implementation Guide

### Creating a New Lending Market

```javascript
// 1. Deploy Strategy (or use existing ERC4626 vault)
const strategy = await deployERC4626Vault(underlyingAsset);

// 2. Deploy Adapter for the strategy
const adapter = await deployERC4626Adapter(strategy.address);

// 3. Deploy Cauldron with the adapter
const cauldron = await deployCauldron({
  collateral: underlyingAsset,
  strategy: strategy.address,
  adapter: adapter.address,
  // ... other parameters
});

// 4. Register with Registry
await registry.registerAdapter(adapter.address, cauldron.address);
await registry.registerCauldron(cauldron.address, strategy.address);
```

### User Interaction Examples

```javascript
// 1. User deposits collateral
const account = await accountFactory.createAccount(user);
await collateral.approve(account.address, amount);
await account.deposit(amount);

// Behind the scenes for deposit:
// - User approves Account to spend collateral
// - Account delegatecalls to Adapter.deposit()
// - Adapter transfers collateral from User to Account
// - Adapter deposits to Strategy on behalf of Account
// - Strategy mints shares for Account

// 2. User borrows mBTC
await cauldron.borrow(borrowAmount);

// Behind the scenes for borrow:
// - Cauldron queries Account's shares via Adapter
// - Cauldron converts shares to collateral value
// - Cauldron checks solvency with Oracle price
// - If solvent, Cauldron mints mBTC to User
// - Cauldron tracks debt against Account address

// 3. User withdraws collateral
await account.redeem(shares, user.address);

// Behind the scenes for withdrawal:
// - Account delegatecalls to Adapter.redeem()
// - Adapter redeems shares from Strategy
// - Account receives collateral from Strategy
// - Account queries Registry for related Cauldrons
// - Account checks solvency with each Cauldron
// - If all solvent, Account transfers collateral to User
// - If any insolvent, transaction reverts entirely
```

## Security Architecture

### Trust Model

- **Internal Trust (Magni Finance)**:
  - **Cauldron trusts Adapter**: Validated through Registry
  - **Account delegatecalls Adapter**: Adapter code executes in Account's context
  - **Users trust Account**: Account proxy security is critical
- **External Trust Boundary**:
  - **Adapter → Strategy**: Adapter must verify external protocol safety
  - **Protocol Integration**: Trust minimization at the Magni Finance boundary
- **Delegatecall Security**:
  - **Context Preservation**: Adapter runs with Account's storage and permissions
  - **Code Trust**: Adapter code must be audited as it runs in user context

### Access Control

- **Registry Validation**: All components must be registered
- **Call Policy**: Restricts Account interactions through whitelisting
- **Owner Permissions**: Operations restricted to Account owners
- **Function Selectors**: Specific functions allowed per contract

### Economic Security

- **Oracle Dependency**: Collateral valuation relies on price oracles for borrowing and solvency checks
- **Solvency Enforcement**: Withdrawals are blocked if they would make any position insolvent
- **Atomic Operations**: All operations are atomic - either fully succeed or fully revert
- **Liquidation Safety**: Under-collateralized positions can be liquidated to maintain protocol health
- **Yield Risk**: Strategy losses affect collateral value but are isolated per Account

## Design Benefits

### 1. Security through Isolation

- Each Account is isolated, limiting risk exposure
- Cauldrons are independent lending markets
- Strategy risks contained at protocol boundaries

### 2. Delegatecall Efficiency

- Adapters act as libraries, reducing deployment costs
- Code reuse without duplicating contract storage
- Gas-efficient operation execution

### 3. Flexible Integration

- Support for any yield protocol via adapter pattern
- Easy addition of new strategies without core changes
- Protocol-agnostic design

### 4. Atomic Operations

- All operations fully succeed or fully revert
- No partial state changes
- User funds protected from inconsistent states

### 5. Solvency Protection

- Automatic checks prevent under-collateralized positions
- Multi-Cauldron validation ensures system-wide health
- Real-time oracle integration for accurate valuations

### 6. Composability

- Modular components can be mixed and matched
- Standard interfaces enable easy integration
- Future-proof architecture for DeFi evolution

---

The Magni Finance architecture balances security, efficiency, and flexibility, enabling integration with diverse DeFi protocols while maintaining robust risk management through account isolation, delegatecall patterns, and comprehensive solvency checks.
