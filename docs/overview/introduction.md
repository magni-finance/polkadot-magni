# Magni Finance Protocol Introduction

- [Key Features](#key-features)
  - [🏦 Isolated Lending Markets (Cauldrons)](#-isolated-lending-markets-cauldrons)
  - [🔄 Yield-Generating Collateral](#-yield-generating-collateral)
  - [🏗️ Account Abstraction](#️-account-abstraction)
- [💰 MagniBTC (mBTC) Token](#-magnibtc-mbtc-token)
- [Protocol Architecture Overview](#protocol-architecture-overview)
  - [Core Components](#core-components)
- [Target Users](#target-users)
  - [🧑‍💻 DeFi Users](#-defi-users)
  - [🏛️ Institutions](#️-institutions)
  - [🔧 Developers \& Integrators](#-developers--integrators)
- [Key Benefits](#key-benefits)
  - [For Borrowers](#for-borrowers)
  - [For the Ecosystem](#for-the-ecosystem)
- [Protocol Mechanics](#protocol-mechanics)
  - [Lending Flow](#lending-flow)
  - [Repayment Flow](#repayment-flow)
  - [Liquidation Protection](#liquidation-protection)
- [Technical Innovation](#technical-innovation)
  - [Strategy Adapter Pattern](#strategy-adapter-pattern)
  - [Account Security Model](#account-security-model)
- [Comparison with Other Protocols](#comparison-with-other-protocols)
- [Getting Started](#getting-started)
  - [For Users](#for-users)
  - [For Developers](#for-developers)
  - [For Strategy Developers](#for-strategy-developers)

Magni Finance is a decentralized lending protocol built on Ethereum that enables users to deposit collateral and borrow MagniBTC (mBTC) tokens through isolated lending markets called "Cauldrons." The protocol is designed with a modular architecture that supports multiple collateral types through separate, risk-isolated lending pools.

## Key Features

### 🏦 Isolated Lending Markets (Cauldrons)

- Each collateral type has its own isolated lending pool
- Risk isolation prevents contagion between different collateral markets
- Customizable parameters per market (interest rates, liquidation ratios, etc.)

### 🔄 Yield-Generating Collateral

- Deposited collateral is deployed to yield-generating strategies
- Users earn yield on their collateral while borrowing against it
- Multiple strategy types: ERC4626 vaults, Simple strategies, Smart Chef farms

### 🏗️ Account Abstraction

- Users interact through smart contract accounts (proxies)
- Enhanced security through whitelisted function calls
- Support for meta-transactions and gasless operations
- Upgradeable account implementations

### 💰 MagniBTC (mBTC) Token

- ERC20 debt token backed by over-collateralized positions
- Only minted when users borrow against their collateral
- Burned when users repay their debt

## Protocol Architecture Overview

```
User EOA → Account Proxy → Cauldron → Strategy → External Protocol
    ↓           ↓             ↓          ↓
Registry ← Call Policy ← Adapter ← Yield Generation
```

### Core Components

1. **Registry**: Central registry managing all protocol contracts and relationships
2. **Account System**: User account abstraction with proxy pattern for enhanced security
3. **Cauldrons**: Individual lending markets for specific collateral types
4. **Strategies**: Yield-generating contracts that deploy collateral to external protocols
5. **Adapters**: Interface layers between cauldrons and strategies

## Target Users

### 🧑‍💻 DeFi Users

- Individuals seeking to borrow against their crypto assets
- Yield farmers looking to maximize returns on collateral
- Bitcoin holders wanting to access DeFi liquidity without selling

### 🏛️ Institutions

- Funds requiring over-collateralized lending
- Treasury managers optimizing capital efficiency
- Market makers accessing leverage for trading strategies

### 🔧 Developers & Integrators

- Protocol developers building on top of Magni Finance
- Wallet developers integrating lending functionality
- DApp creators offering lending services to users

## Key Benefits

### For Borrowers

- **Capital Efficiency**: Earn yield on collateral while borrowing
- **Flexibility**: Multiple collateral types and borrowing options
- **Security**: Isolated markets prevent cross-contamination of risk
- **Upgradeable**: Account system supports protocol improvements

### For the Ecosystem

- **Modularity**: Easy to add new collateral types and strategies
- **Composability**: Clean interfaces for integration with other protocols
- **Transparency**: All operations are on-chain and auditable
- **Innovation**: Support for novel yield strategies and collateral types

## Protocol Mechanics

### Lending Flow

1. User creates an Account proxy through AccountFactory
2. User deposits collateral into a specific Cauldron
3. Cauldron deploys collateral to yield-generating Strategy
4. User borrows mBTC against their collateral position
5. Borrowed mBTC is minted and transferred to user

### Repayment Flow

1. User repays mBTC debt to the Cauldron
2. mBTC tokens are burned, reducing user's debt
3. User can withdraw collateral proportional to debt reduction
4. Collateral is redeemed from the Strategy back to the user

### Liquidation Protection

- Oracle-based price monitoring for all collateral types
- Automated liquidation when positions become under-collateralized
- Liquidation bonuses incentivize third-party liquidators
- Multi-step liquidation process protects user positions

## Technical Innovation

### Strategy Adapter Pattern

Magni Finance uses a novel adapter pattern that allows cauldrons to integrate with any yield-generating protocol:

- **ERC4626 Adapters**: For standard vault protocols
- **Simple Adapters**: For basic token farming
- **Smart Chef Adapters**: For PancakeSwap-style farms
- **Custom Adapters**: For protocol-specific integrations

### Account Security Model

The account system implements multiple security layers:

- **Call Whitelisting**: Only approved functions can be called
- **Solvency Checks**: Automatic verification of account health
- **Upgradeable Logic**: Support for security improvements
- **Meta-Transactions**: Gasless operations for better UX

## Comparison with Other Protocols

| Feature | Magni Finance | MakerDAO | AAVE | Abracadabra |
| --- | --- | --- | --- | --- |
| Collateral Yield | ✅ Active yield generation | ❌ No yield on collateral | ❌ No yield on collateral | ✅ Limited yield strategies |
| Risk Isolation | ✅ Per-market isolation | ✅ Individual vaults | ❌ Shared risk pool | ✅ Cauldron-based isolation |
| Account Abstraction | ✅ Smart contract accounts | ❌ Direct EOA interaction | ❌ Direct EOA interaction | ❌ Direct EOA interaction |
| Strategy Flexibility | ✅ Multiple strategy types | ❌ No strategies | ❌ No strategies | ✅ BentoBox-based |
| Upgradeable Design | ✅ Modular upgrades | ⚠️ Limited upgradeability | ✅ Proxy-based upgrades | ⚠️ Limited upgradeability |

## Getting Started

### For Users

1. Visit the Magni Finance dApp
2. Connect your Ethereum wallet
3. Create an Account proxy (one-time setup)
4. Choose a collateral type and Cauldron
5. Deposit collateral and borrow mBTC

### For Developers

1. Review the [Architecture Documentation](./architecture.md)
2. Study the [Core Contracts](../core-contracts/) specifications
3. Explore [Integration Examples](../deployment/deployment-guide.md)
4. Test integrations on testnets first

### For Strategy Developers

1. Understand the [Strategy Integration Guide](../lending-markets/strategy-integration.md)
2. Review existing [Adapter Implementations](../lending-markets/instances/)
3. Follow the [Deployment Guide](../deployment/deployment-guide.md)
4. Submit your strategy for community review

---

_For detailed technical specifications, continue to the [Architecture Documentation](./architecture.md) or explore specific [Core Contracts](../core-contracts/)._
