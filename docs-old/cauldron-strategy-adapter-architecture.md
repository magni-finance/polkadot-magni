# Cauldron, Strategy, and Adapter Architecture

## Executive Summary

The Magni Finance protocol employs a three-layer architecture for managing collateral and yield generation:

- **Cauldrons**: Core lending pools that handle user borrowing and debt management
- **Adapters**: Bridge contracts that standardize interactions between Magni Finance and external protocols
- **Strategies**: External yield-generating protocols (typically ERC4626 vaults, SmartChef pools, etc.)

This separation of concerns enables Magni Finance to integrate with any external yield source while maintaining consistent lending operations within the protocol boundaries.

## Architecture Overview

```mermaid
flowchart TB
    subgraph MagniFinance[" Magni Finance "]
      subgraph UserLayer[" User Interaction Layer "]
          User[User EOA]
          Account[User Account Proxy]
      end

      subgraph LendingLayer[" Lending Layer "]
          Cauldron[Cauldron Contract]
          Registry[Registry]
          MagniBTC[MagniBTC Token]
      end

      subgraph AdapterLayer[" Adapter Layer "]
          Adapter[Adapter Contract]
      end
    end


    subgraph ExternalProtocol[" External Protocol "]
        Strategy[Strategy Contract<br>e.g., ERC4626 Vault, SmartChef]

    end

    User -->|"(1) Deposit collateral"| Account
    Account -->|"(2) Call addCollateral"| Cauldron
    Cauldron -->|"(3) Transfer collateral"| Adapter
    Adapter -->|"(4) Deposit to vault"| Strategy
    Strategy -->|"(5) Generate yield"| Strategy

    Strategy -->|"(6) Return shares"| Adapter
    Adapter -->|"(7) Track shares"| Account
    Cauldron -->|"(8) Enable borrowing"| MagniBTC

    Registry -.->|Validates| Cauldron
    Registry -.->|Validates| Adapter

    style Cauldron fill:#e1f5fe
    style Adapter fill:#fff3e0
    style Strategy fill:#f3e5f5
```

## Component Relationships

### 1. Cauldron → Adapter Relationship

The Cauldron relies on the Adapter for all collateral operations:

```solidity
// CauldronBase.sol - Key storage
IAdapter public override adapter;  // Single adapter per cauldron

// Key interactions:
// 1. Deposit collateral through adapter
adapter.deposit(assets, recipient);

// 2. Redeem collateral through adapter
adapter.redeem(shares, recipient, owner);

// 3. Query user collateral shares
uint256 collateralShare = adapter.sharesOf(userAccount);

// 4. Convert between shares and assets
uint256 assets = adapter.convertToAssets(shares);
uint256 shares = adapter.convertToShares(assets);
```

**Key Characteristics:**

- **One-to-One Mapping**: Each Cauldron has exactly one Adapter
- **Abstraction Layer**: Cauldron never directly interacts with Strategy
- **Share Accounting**: Adapter manages share-to-asset conversions

### 2. Adapter → Strategy Relationship

The Adapter acts as a critical bridge between Magni Finance and external protocols. It sits at the protocol boundary and handles all interactions with external strategies:

```solidity
// ERC4626Adapter.sol - Key components
IERC4626 public immutable erc4626;  // The strategy vault
IERC20 public immutable asset;      // The underlying asset

// Core operations:
// 1. Deposit flow
function deposit(uint256 assets_, address receiver_) external returns (uint256 shares) {
    asset.safeTransferFrom(msg.sender, address(this), assets_);
    asset.forceApprove(address(erc4626), assets_);
    return erc4626.deposit(assets_, receiver_);  // Deposit to strategy
}

// 2. Redemption flow
function redeem(uint256 shares_, address recipient_, address owner_) external returns (uint256 assets) {
    return erc4626.redeem(shares_, recipient_, owner_);  // Redeem from strategy
}

// 3. Share tracking
function sharesOf(address account) external view returns (uint256) {
    return erc4626.balanceOf(account);  // Query strategy shares
}
```

**Key Characteristics:**

- **Protocol Boundary**: Acts as the interface between Magni Finance and external protocols
- **Protocol Agnostic**: Can wrap any ERC4626-compliant vault, SmartChef pools, or other yield sources
- **Standardized Interface**: Provides consistent IAdapter interface to Magni Finance internals
- **Trust Boundary**: Handles security and validation at the protocol edge

### 3. Strategy Implementation (External Protocol)

Strategies are external yield-generating protocols that exist outside of Magni Finance's control. These can be ERC4626 vaults, SmartChef pools, or any other yield-generating protocol:

```solidity
// MockERC4626Strategy.sol - Example implementation
contract MockERC4626Strategy is ERC4626 {
    // Standard ERC4626 functions:
    // - deposit(assets, receiver) → shares
    // - redeem(shares, receiver, owner) → assets
    // - convertToShares(assets) → shares
    // - convertToAssets(shares) → assets
    // - totalAssets() → total managed assets
    // - totalSupply() → total shares

    // Yield generation (protocol-specific)
    function distributeReward(uint256 assets) external {
        // Add yield to the vault
    }
}
```

**Key Characteristics:**

- **External Control**: Operated by third-party protocols (Yearn, Aave, PancakeSwap, etc.)
- **Yield Generation**: Manages actual yield-generating strategies independently
- **Share-Based**: Issues shares or LP tokens representing proportional ownership
- **Protocol Diversity**: Can be any yield protocol with standardized interfaces

## Data Flow Patterns

### Collateral Deposit Flow

```mermaid
sequenceDiagram
    participant User
    participant Account
    participant Cauldron
    participant Adapter
    participant Strategy
    participant Asset as Collateral Token

    User->>Account: addCollateral(amount)
    Account->>Asset: transfer tokens to Account
    Account->>Cauldron: addCollateral(share, false)
    Cauldron->>Adapter: deposit(assets, Account)
    Adapter->>Asset: transferFrom(Account)
    Adapter->>Asset: approve(Strategy)
    Adapter->>Strategy: deposit(assets, Account)
    Strategy->>Strategy: mint shares
    Strategy-->>Adapter: return shares
    Adapter-->>Cauldron: return shares
    Cauldron->>Cauldron: Update totalCollateralShare
```

### Borrowing Flow

```mermaid
sequenceDiagram
    participant User
    participant Account
    participant Cauldron
    participant Adapter
    participant MagniBTC
    participant Oracle

    User->>Account: borrow(amount)
    Account->>Cauldron: borrow(to, amount)
    Cauldron->>Adapter: sharesOf(Account)
    Adapter-->>Cauldron: collateral shares
    Cauldron->>Adapter: convertToAssets(shares)
    Adapter-->>Cauldron: collateral value
    Cauldron->>Oracle: get exchange rate
    Oracle-->>Cauldron: price data
    Cauldron->>Cauldron: Check solvency
    alt Is Solvent
        Cauldron->>MagniBTC: mint(to, amount)
        MagniBTC-->>User: transfer mBTC
        Cauldron->>Cauldron: Update userBorrowPart
    else Not Solvent
        Cauldron-->>Account: Revert "user insolvent"
    end
```

### Collateral Withdrawal Flow

```mermaid
sequenceDiagram
    participant User
    participant Account
    participant Cauldron
    participant Adapter
    participant Strategy

    User->>Account: removeCollateral(share)
    Account->>Cauldron: removeCollateral(to, share)
    Cauldron->>Cauldron: Check solvency
    Cauldron->>Account: redeem via executeByCauldron
    Account->>Adapter: redeem(shares, to, Account)
    Adapter->>Strategy: redeem(shares, to, Account)
    Strategy->>Strategy: burn shares
    Strategy-->>User: transfer assets
    Cauldron->>Cauldron: Update totalCollateralShare
```

## Key Interfaces

### IAdapter Interface

```solidity
interface IAdapter {
    // Core operations
    function deposit(uint256 assets_, address recipient_) external returns (uint256 shares);
    function redeem(uint256 shares_, address recipient_, address owner_) external returns (uint256 assets);

    // Share queries
    function sharesOf(address account) external view returns (uint256);
    function canTransferShare() external view returns (bool);

    // Conversions
    function convertToAssets(uint256 shares) external view returns (uint256);
    function convertToShares(uint256 assets) external view returns (uint256);

    // Totals (replacing BentoBox)
    function totals() external view returns (Rebase memory);
}
```

### IStrategy Interface (Minimal)

```solidity
interface IStrategy {
    // Currently minimal - strategies are accessed through adapters
    // Most strategies implement ERC4626 standard
}
```

### ICauldron Interface (Adapter-Related)

```solidity
interface ICauldron {
    // Adapter reference
    function adapter() external view returns (IAdapter);
    function strategy() external view returns (IStrategy);

    // Collateral tracking
    function userCollateralShare() external view returns (uint256);
    function totalCollateralShare() external view returns (uint256);
}
```

## Registry Integration

The Registry manages relationships between components:

```solidity
// Registry.sol - Key mappings
mapping(address => bool) public isAdapter;           // Validates adapters
mapping(address => address) public adapterToCauldron; // Maps adapter to its cauldron
mapping(address => address) public strategyToCauldrons; // Linked list of cauldrons per strategy

// Registration functions
function registerAdapter(address adapter, address cauldron);
function registerCauldron(address cauldron, address strategy);
```

**Relationship Rules:**

- One Adapter can serve one Cauldron
- One Strategy can serve multiple Cauldrons (via different Adapters)
- Registry validates all component interactions

## Design Patterns & Benefits

### 1. Separation of Concerns

- **Magni Finance Internal**:
  - **Cauldron**: Focuses on lending logic (borrowing, liquidation, interest)
  - **Adapter**: Handles protocol boundary and external integrations
  - **Registry**: Manages component validation and relationships
- **External Protocol**:
  - **Strategy**: Manages yield generation independently outside Magni Finance

### 2. Flexibility

- **Protocol Agnostic**: Support any external yield protocol without Cauldron changes
- **Strategy Migration**: Can switch between external protocols via Adapter updates
- **Multiple Collateral Types**: Each Cauldron+Adapter pair supports different assets
- **Cross-Protocol Integration**: Single Magni Finance instance can integrate with multiple external protocols

### 3. Risk Isolation

- **Per-Market Risk**: Each Cauldron is an isolated lending market
- **External Protocol Risk**: Risks from external yield protocols are contained at the Adapter boundary
- **Protocol Boundary Safety**: Adapter validates all cross-protocol interactions
- **Internal Consistency**: Magni Finance core logic remains unaffected by external protocol changes

### 4. Composability

- **Modular Components**: Mix and match Cauldrons, Adapters, and Strategies
- **Reusable Adapters**: One Adapter implementation can serve multiple similar strategies
- **Standard Interfaces**: Easy integration with external protocols

## Implementation Examples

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

### User Interaction Flow

```javascript
// User deposits collateral and borrows
const account = await accountFactory.createAccount(user);
await collateral.approve(account.address, amount);
await account.addCollateral(amount);
await account.borrow(borrowAmount);

// Behind the scenes:
// 1. Account transfers collateral to itself
// 2. Account calls Cauldron.addCollateral()
// 3. Cauldron calls Adapter.deposit()
// 4. Adapter deposits to Strategy (ERC4626 vault)
// 5. Strategy returns shares to Account
// 6. Cauldron tracks Account's collateral share
// 7. Account can now borrow against collateral value
```

## Security Considerations

### 1. Trust Boundaries

- **Internal Trust (Magni Finance)**:
  - **Cauldron trusts Adapter**: Validated through Registry
  - **Users trust Account**: Account proxy security is critical
- **External Trust Boundary**:
  - **Adapter → Strategy**: Adapter must verify external protocol safety
  - **Protocol Integration**: Trust minimization at the Magni Finance boundary

### 2. Access Control

- **Registry Validation**: All components must be registered
- **Call Policy**: Restricts Account interactions
- **Owner Permissions**: Cauldron operations restricted to Account owners

### 3. Economic Security

- **Oracle Dependency**: Collateral valuation relies on price oracles
- **Liquidation Safety**: Adapter must handle liquidations correctly
- **Yield Risk**: Strategy losses affect collateral value

## Summary

The Cauldron-Adapter-Strategy architecture provides a robust, flexible foundation for Magni Finance's lending protocol:

**Within Magni Finance:**

1. **Cauldrons** manage lending operations and user debt
2. **Adapters** act as secure bridges to external protocols
3. **Registry** ensures component validation and relationships

**External Integration:** 4. **Strategies** (external protocols) generate yield on deposited collateral

This architecture enables Magni Finance to:

- Integrate with any external yield protocol (ERC4626 vaults, SmartChef, etc.)
- Maintain clear protocol boundaries and risk isolation
- Upgrade or switch external integrations without affecting core logic
- Keep Magni Finance's lending logic independent from external protocol changes

The design prioritizes security at protocol boundaries while maintaining flexibility for diverse yield source integration.
