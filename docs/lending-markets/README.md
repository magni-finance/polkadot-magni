# Lending Markets

- [Architecture Overview](#architecture-overview)
- [Core Components](#core-components)
  - [🏦 Cauldron Base](#-cauldron-base)
  - [🎯 Market Instances](#-market-instances)
    - [ERC4626 Markets](#erc4626-markets)
    - [Simple Markets](#simple-markets)
    - [Smart Chef Markets](#smart-chef-markets)
- [Lending Flow Architecture](#lending-flow-architecture)
  - [Deposit \& Borrow Process](#deposit--borrow-process)
  - [Repayment \& Withdrawal Process](#repayment--withdrawal-process)
- [Key Features](#key-features)
  - [🔒 Risk Isolation](#-risk-isolation)
  - [⚡ Yield Generation](#-yield-generation)
  - [📊 Interest Rate Model](#-interest-rate-model)
  - [🛡️ Liquidation Protection](#️-liquidation-protection)
- [Market Parameters](#market-parameters)
  - [Core Configuration](#core-configuration)
  - [Precision Constants](#precision-constants)
- [Strategy Integration Patterns](#strategy-integration-patterns)
  - [Adapter Interface](#adapter-interface)
  - [Strategy Types Comparison](#strategy-types-comparison)
- [Integration Examples](#integration-examples)
  - [Frontend Integration](#frontend-integration)
  - [Contract Integration](#contract-integration)
- [Testing Patterns](#testing-patterns)
  - [Market Integration Testing](#market-integration-testing)
- [Security Considerations](#security-considerations)
  - [Oracle Dependencies](#oracle-dependencies)
  - [Liquidation Mechanisms](#liquidation-mechanisms)
  - [Strategy Risks](#strategy-risks)
- [Deployment Process](#deployment-process)
  - [Market Creation Steps](#market-creation-steps)
  - [Configuration Validation](#configuration-validation)

The Magni Finance lending markets are built around the Cauldron architecture, providing isolated lending pools for different collateral types. Each market integrates with yield-generating strategies through adapter patterns, maximizing capital efficiency for users.

## Architecture Overview

```
Cauldron (Core Lending Logic)
    ├── CauldronBase (Shared Functionality)
    └── Instance Types
        ├── ERC4626Cauldron (Vault Integration)
        ├── SimpleCauldron (Direct Token Strategies)
        └── SmartChefCauldron (PancakeSwap Integration)

Strategy Integration Layer
    ├── ERC4626Adapter (Standard Vault Protocol)
    ├── SimpleAdapter (Token Farming)
    └── SmartChefAdapter (LP Token Farming)
```

## Core Components

### 🏦 [Cauldron Base](./cauldron-base/)

**Purpose**: Core lending functionality shared across all market types

**Key Contracts**:

- **[Cauldron](./cauldron-base/Cauldron.md)** - Main lending implementation with interest accrual
- **[CauldronBase](./cauldron-base/CauldronBase.md)** - Abstract base with shared state and utilities

**Core Features**:

- Interest accrual using BoringMath rebase library
- Collateral management through strategy integration
- Oracle-based liquidation system
- Borrowing limits and fee collection
- Account-based access control

### 🎯 [Market Instances](./instances/)

**Purpose**: Specialized implementations for different yield strategies

#### ERC4626 Markets

- **[ERC4626Cauldron](./instances/erc4626/ERC4626Cauldron.md)** - Integration with ERC4626 vaults
- **[ERC4626Adapter](./instances/erc4626/ERC4626Adapter.md)** - Standard vault protocol adapter

**Use Cases**: Yearn vaults, AAVE lending pools, compound protocols

#### Simple Markets

- **[SimpleCauldron](./instances/simple/SimpleCauldron.md)** - Direct token staking strategies
- **[SimpleAdapter](./instances/simple/SimpleAdapter.md)** - Basic token farming adapter

**Use Cases**: Single token staking, simple reward contracts

#### Smart Chef Markets

- **[SmartChefCauldron](./instances/smart-chef/SmartChefCauldron.md)** - PancakeSwap farm integration
- **[SmartChefAdapter](./instances/smart-chef/SmartChefAdapter.md)** - LP token farming adapter

**Use Cases**: PancakeSwap farms, LP token yield farming

## Lending Flow Architecture

### Deposit & Borrow Process

```mermaid
sequenceDiagram
    participant User
    participant Account
    participant Cauldron
    participant Adapter
    participant Strategy
    participant MagniBTC

    Note over User,MagniBTC: Collateral Deposit & Borrowing

    User->>Account: Deposit collateral tokens
    Account->>Cauldron: addCollateral(amount)
    Cauldron->>Adapter: deposit(assets, recipient)
    Adapter->>Strategy: Deploy to yield source
    Strategy-->>Adapter: Return strategy shares
    Adapter-->>Cauldron: Return shares to track

    User->>Account: Request borrow
    Account->>Cauldron: borrow(amount)
    Cauldron->>Cauldron: Check collateralization ratio
    Cauldron->>MagniBTC: mint(user, amount)
    MagniBTC-->>User: Transfer mBTC tokens
```

### Repayment & Withdrawal Process

```mermaid
sequenceDiagram
    participant User
    participant Account
    participant Cauldron
    participant Adapter
    participant Strategy
    participant MagniBTC

    Note over User,MagniBTC: Debt Repayment & Withdrawal

    User->>Account: Repay mBTC debt
    Account->>Cauldron: repay(amount)
    Cauldron->>MagniBTC: burnFrom(user, amount)

    User->>Account: Withdraw collateral
    Account->>Cauldron: removeCollateral(shares)
    Cauldron->>Adapter: redeem(shares, recipient, owner)
    Adapter->>Strategy: Withdraw from yield source
    Strategy-->>User: Return underlying tokens
```

## Key Features

### 🔒 Risk Isolation

- Each collateral type has its own Cauldron
- Independent risk parameters and liquidation thresholds
- Prevents contagion between different asset types

### ⚡ Yield Generation

- Deposited collateral actively earns yield through strategies
- Multiple adapter types support various yield sources
- Capital efficiency through productive collateral

### 📊 Interest Rate Model

- Time-based interest accrual using per-second rates
- Compound interest through BoringMath rebase mechanics
- Configurable interest rates per market

### 🛡️ Liquidation Protection

- Oracle-based price monitoring
- Automated liquidation for under-collateralized positions
- Liquidation bonuses incentivize third-party liquidators

## Market Parameters

### Core Configuration

| Parameter | Description | Typical Range |
| --- | --- | --- |
| `INTEREST_PER_SECOND` | Annual interest rate converted to per-second | 1-10% APR |
| `LIQUIDATION_MULTIPLIER` | Bonus paid to liquidators | 105-110% |
| `COLLATERIZATION_RATE` | Minimum collateral ratio required | 120-150% |
| `BORROW_OPENING_FEE` | One-time fee for opening borrows | 0.5-1% |

### Precision Constants

```solidity
uint256 internal constant EXCHANGE_RATE_PRECISION = 1e18;
uint256 internal constant LIQUIDATION_MULTIPLIER_PRECISION = 1e5;
uint256 internal constant BORROW_OPENING_FEE_PRECISION = 1e5;
uint256 internal constant COLLATERIZATION_RATE_PRECISION = 1e5;
```

## Strategy Integration Patterns

### Adapter Interface

All strategy adapters implement the `IAdapter` interface:

```solidity
interface IAdapter {
    function deposit(uint256 assets, address receiver) external returns (uint256 shares);
    function redeem(uint256 shares, address recipient, address owner) external returns (uint256 assets);
    function sharesOf(address account) external view returns (uint256);
    function convertToAssets(uint256 shares) external view returns (uint256);
    function convertToShares(uint256 assets) external view returns (uint256);
    function totals() external view returns (Rebase memory);
    function canTransferShare() external view returns (bool);
}
```

### Strategy Types Comparison

| Strategy Type  | Yield Source    | Complexity | Gas Cost | Flexibility |
| -------------- | --------------- | ---------- | -------- | ----------- |
| **ERC4626**    | Standard vaults | Medium     | Medium   | High        |
| **Simple**     | Direct staking  | Low        | Low      | Low         |
| **Smart Chef** | LP farming      | High       | High     | Medium      |

## Integration Examples

### Frontend Integration

**Market Discovery**:

```typescript
// Get all cauldrons for a strategy
const cauldrons = await registry.getCauldrons(strategyAddress);

// Get market information
for (const cauldronAddress of cauldrons) {
  const cauldron = new ethers.Contract(cauldronAddress, CauldronABI, provider);

  const collateral = await cauldron.collateral();
  const strategy = await cauldron.strategy();
  const adapter = await cauldron.adapter();

  console.log(`Market: ${collateral} via ${strategy}`);
}
```

**User Positions**:

```typescript
// Check user's collateral and debt in a market
const userAddress = await account.owner();
const collateralShares = await cauldron.userCollateralShare(userAddress);
const borrowPart = await cauldron.userBorrowPart(userAddress);

// Convert to asset amounts
const collateralAssets = await adapter.convertToAssets(collateralShares);
const debtAmount = await mbtc.balanceOf(userAddress);
```

**Yield Information**:

```typescript
// Get strategy performance data
const totals = await adapter.totals();
const totalAssets = totals.elastic;
const totalShares = totals.base;

// Calculate current exchange rate
const exchangeRate =
  totalShares > 0 ? (totalAssets * 1e18) / totalShares : 1e18;
```

### Contract Integration

**Custom Strategy Development**:

```solidity
contract CustomAdapter is IAdapter {
    // Implement required interface functions
    function deposit(uint256 assets, address receiver) external override returns (uint256 shares) {
        // Custom yield strategy logic
        return _deployToCustomStrategy(assets, receiver);
    }

    function redeem(uint256 shares, address recipient, address owner) external override returns (uint256 assets) {
        // Custom withdrawal logic
        return _withdrawFromCustomStrategy(shares, recipient, owner);
    }

    // ... implement other required functions
}
```

## Testing Patterns

### Market Integration Testing

```typescript
describe("Cauldron Integration", () => {
  it("should handle full lending cycle", async () => {
    // Setup
    const initialCollateral = ethers.parseEther("10");
    const borrowAmount = ethers.parseEther("5");

    // Deposit collateral
    await account.execute(
      cauldron.address,
      0,
      cauldron.interface.encodeFunctionData("addCollateral", [
        initialCollateral,
      ]),
    );

    // Verify collateral was deposited to strategy
    const shares = await cauldron.userCollateralShare(account.address);
    expect(shares).to.be.gt(0);

    // Borrow against collateral
    await account.execute(
      cauldron.address,
      0,
      cauldron.interface.encodeFunctionData("borrow", [borrowAmount]),
    );

    // Verify mBTC was minted
    const mbtcBalance = await mbtc.balanceOf(user.address);
    expect(mbtcBalance).to.equal(borrowAmount);

    // Verify position is solvent
    expect(await cauldron.isSolvent(account.address)).to.be.true;
  });
});
```

## Security Considerations

### Oracle Dependencies

- Price feed accuracy critical for liquidation decisions
- Oracle manipulation protection through time delays
- Multiple oracle sources for price validation

### Liquidation Mechanisms

- Liquidation thresholds prevent bad debt accumulation
- Liquidation bonuses ensure economic incentives for liquidators
- Gradual liquidation to minimize price impact

### Strategy Risks

- Smart contract risk in underlying yield strategies
- Impermanent loss risk for LP token strategies
- Strategy adapter validation and testing requirements

## Deployment Process

### Market Creation Steps

1. Deploy strategy contracts (vault, farm, etc.)
2. Deploy adapter contract for strategy integration
3. Deploy cauldron instance with configuration
4. Register cauldron and adapter in protocol registry
5. Configure oracle feeds and validation
6. Set initial market parameters and limits

### Configuration Validation

```typescript
// Verify market setup
const marketConfig = {
  cauldron: await deployCauldron(initParams),
  adapter: await deployAdapter(strategyAddress),
  oracle: await deployOracle(priceFeedAddress),
};

// Validate configuration
expect(await marketConfig.cauldron.adapter()).to.equal(
  marketConfig.adapter.address,
);
expect(await marketConfig.cauldron.oracle()).to.equal(
  marketConfig.oracle.address,
);
expect(await registry.isCauldron(marketConfig.cauldron.address)).to.be.true;
```

---

_Magni Finance lending markets provide isolated, yield-generating lending pools with flexible strategy integration, enabling users to borrow against productive collateral while maintaining system security through risk isolation._
