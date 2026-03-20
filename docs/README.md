# Magni Finance Smart Contract Documentation

Welcome to the comprehensive documentation for Magni Finance smart contracts. This documentation provides detailed technical specifications, integration guides, and reference materials for developers working with the Magni Finance DeFi lending protocol.

## Table of Contents

### 📖 [Overview](./overview/)
- [Introduction](./overview/introduction.md) - Protocol overview and key concepts
- [Architecture](./overview/architecture.md) - System design and component interactions
- [Glossary](./overview/glossary.md) - DeFi and protocol-specific terminology

### 🔧 [Core Contracts](./core-contracts/)
Essential infrastructure contracts that power the Magni Finance protocol:

#### Registry System
- [Registry](./core-contracts/registry/Registry.md) - Central contract registry and management

#### Account System
- [Account System Overview](./core-contracts/account-system/overview.md) - Account abstraction architecture
- [AccountFactory](./core-contracts/account-system/AccountFactory.md) - User account proxy creation
- [Account](./core-contracts/account-system/Account.md) - Core account implementation
- [AccountProxy](./core-contracts/account-system/AccountProxy.md) - Minimal proxy pattern

#### Token Contracts
- [MagniBTC](./core-contracts/token/MagniBTC.md) - Primary debt token

#### Access Control
- [CallWhitelist](./core-contracts/access-control/CallWhitelist.md) - Function whitelisting and validation

### 🏦 [Lending Markets](./lending-markets/)
Cauldron-based lending system and implementations:

#### Base Contracts
- [Cauldron](./lending-markets/cauldron-base/Cauldron.md) - Core lending functionality
- [CauldronBase](./lending-markets/cauldron-base/CauldronBase.md) - Base contract abstractions

#### Instance Types
- **ERC4626 Instances**
  - [ERC4626Cauldron](./lending-markets/instances/erc4626/ERC4626Cauldron.md) - ERC4626 vault integration
  - [ERC4626Adapter](./lending-markets/instances/erc4626/ERC4626Adapter.md) - ERC4626 strategy adapter
- **Simple Instances**
  - [SimpleCauldron](./lending-markets/instances/simple/SimpleCauldron.md) - Basic lending markets
  - [SimpleAdapter](./lending-markets/instances/simple/SimpleAdapter.md) - Simple strategy adapter
- **Smart Chef Instances**
  - [SmartChefCauldron](./lending-markets/instances/smart-chef/SmartChefCauldron.md) - PancakeSwap Smart Chef integration
  - [SmartChefAdapter](./lending-markets/instances/smart-chef/SmartChefAdapter.md) - Smart Chef strategy adapter

#### Strategy Integration
- [Strategy Integration Guide](./lending-markets/strategy-integration.md) - How strategies work with cauldrons

### 📋 [Interfaces](./interfaces/)
- [Interface Reference](./interfaces/interface-reference.md) - Complete interface specifications

### 🚀 [Deployment](./deployment/)
- [Deployment Guide](./deployment/deployment-guide.md) - Contract deployment instructions
- [Configuration](./deployment/configuration.md) - Parameter configuration guide
- [Network Addresses](./deployment/network-addresses.md) - Deployed contract addresses

### 📚 [Technical Reference](./technical-reference/)
- [Interest Model](./technical-reference/interest-model.md) - Mathematical formulas and accrual mechanisms
- [Liquidation Mechanics](./technical-reference/liquidation-mechanics.md) - Liquidation triggers and calculations
- [Oracle Integration](./technical-reference/oracle-integration.md) - Price feed integration
- [Math Libraries](./technical-reference/math-libraries.md) - BoringMath and mathematical utilities

### 📊 [Diagrams](./diagrams/)
Visual representations of system architecture and flows:
- [System Architecture](./diagrams/system-architecture.mmd) - Overall system components
- [User Flows](./diagrams/user-flows.mmd) - User interaction sequences  
- [Contract Relationships](./diagrams/contract-relationships.mmd) - Contract dependency graph

## Quick Start

For developers looking to integrate with Magni Finance:

1. **Understand the Architecture**: Start with [System Architecture](./overview/architecture.md)
2. **Review Core Contracts**: Focus on [Registry](./core-contracts/registry/Registry.md) and [Account System](./core-contracts/account-system/overview.md)
3. **Explore Lending Markets**: Understand [Cauldron](./lending-markets/cauldron-base/Cauldron.md) functionality
4. **Check Deployment Info**: Review [Network Addresses](./deployment/network-addresses.md) for contract locations

## Version Information

- **Solidity Version**: 0.8.23
- **OpenZeppelin Contracts**: ^5.0.0
- **Documentation Version**: 1.0.0
- **Last Updated**: {{ current_date }}

## Contributing

When contributing to the documentation:

1. Follow the established structure and formatting
2. Include practical code examples using ethers.js/wagmi
3. Cross-reference related contracts and documentation
4. Update version information and timestamps
5. Validate Mermaid diagrams before submission

## Support

For technical questions about the contracts:

- Review the [Technical Reference](./technical-reference/) section
- Check [Interface Reference](./interfaces/interface-reference.md) for function specifications
- Examine [Strategy Integration Guide](./lending-markets/strategy-integration.md) for implementation patterns

---

*This documentation is automatically generated from smart contract source code and maintained to reflect the latest contract implementations.*
