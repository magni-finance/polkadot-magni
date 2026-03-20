# Magni Finance Glossary

- [Protocol-Specific Terms](#protocol-specific-terms)
  - [Account](#account)
  - [Account Factory](#account-factory)
  - [Account Proxy](#account-proxy)
  - [Adapter](#adapter)
  - [Call Policy (CallWhitelist)](#call-policy-callwhitelist)
  - [Cauldron](#cauldron)
  - [Collateral Share](#collateral-share)
- [MagniBTC (mBTC)](#magnibtc-mbtc)
  - [Registry](#registry)
  - [Strategy](#strategy)
- [DeFi Terms](#defi-terms)
  - [APR (Annual Percentage Rate)](#apr-annual-percentage-rate)
  - [APY (Annual Percentage Yield)](#apy-annual-percentage-yield)
  - [Collateral](#collateral)
  - [Collateralization Ratio](#collateralization-ratio)
  - [Liquidation](#liquidation)
  - [Liquidation Multiplier](#liquidation-multiplier)
  - [Oracle](#oracle)
  - [Over-collateralized](#over-collateralized)
  - [Slippage](#slippage)
  - [Total Value Locked (TVL)](#total-value-locked-tvl)
  - [Yield](#yield)
- [Technical Terms](#technical-terms)
  - [ERC-20](#erc-20)
  - [ERC-4626](#erc-4626)
  - [EIP-712](#eip-712)
  - [Meta-transaction](#meta-transaction)
  - [Proxy Pattern](#proxy-pattern)
  - [Rebase](#rebase)
  - [Reentrancy Guard](#reentrancy-guard)
- [Mathematical Terms](#mathematical-terms)
  - [Basis Points (bps)](#basis-points-bps)
  - [Interest Per Second](#interest-per-second)
  - [Precision](#precision)
  - [Wei](#wei)
- [Ecosystem Terms](#ecosystem-terms)
  - [Boring Crypto](#boring-crypto)
  - [Chainlink](#chainlink)
  - [PancakeSwap](#pancakeswap)
  - [Yearn Finance](#yearn-finance)
- [Security Terms](#security-terms)
  - [Access Control](#access-control)
  - [Blacklist](#blacklist)
  - [Multi-signature (Multisig)](#multi-signature-multisig)
  - [Solvency Check](#solvency-check)
  - [Whitelist](#whitelist)
- [Gas and Performance Terms](#gas-and-performance-terms)
  - [Gas](#gas)
  - [Gas Optimization](#gas-optimization)
  - [Batch Operation](#batch-operation)
- [Governance Terms](#governance-terms)
  - [DAO (Decentralized Autonomous Organization)](#dao-decentralized-autonomous-organization)
  - [Governance Token](#governance-token)
  - [Timelock](#timelock)

This glossary provides definitions for DeFi terminology and Magni Finance-specific terms used throughout the protocol documentation.

## Protocol-Specific Terms

### Account

A smart contract proxy that acts as a user's identity within the Magni Finance protocol. Each user creates an Account through the AccountFactory, which provides enhanced security features like function whitelisting and solvency checks.

### Account Factory

A contract responsible for creating and managing Account proxies for users. It maintains references to account implementations and handles version upgrades.

### Account Proxy

A minimal proxy contract that delegates calls to the Account implementation. This pattern allows for upgradeable account logic while maintaining persistent user addresses.

### Adapter

An interface layer between Cauldrons and external yield-generating strategies. Adapters implement protocol-specific logic to interact with different types of yield sources (ERC4626 vaults, farming contracts, etc.).

### Call Policy (CallWhitelist)

A security contract that validates which functions Account contracts are allowed to call. It implements function whitelisting and post-execution solvency checks.

### Cauldron

An isolated lending market that allows users to deposit a specific type of collateral and borrow MagniBTC (mBTC) against it. Each collateral type has its own Cauldron to prevent risk contagion.

### Collateral Share

A unit representing a user's proportional ownership of collateral deposited in a Cauldron. Shares may differ from the underlying token amount due to yield generation.

### MagniBTC (mBTC)

The primary debt token of the Magni Finance protocol. It's minted when users borrow against their collateral and burned when they repay their debt.

### Registry

The central contract that manages relationships between all protocol components. It validates which contracts are authorized and maintains mappings between strategies, adapters, and cauldrons.

### Strategy

A yield-generating contract that accepts collateral deposits and deploys them to external protocols to earn yield. Strategies implement standardized interfaces for deposit/withdrawal operations.

## DeFi Terms

### APR (Annual Percentage Rate)

The yearly interest rate charged on borrowed funds, expressed as a percentage. Unlike APY, APR does not account for compounding effects.

### APY (Annual Percentage Yield)

The real rate of return earned on an investment, taking into account the effect of compounding interest over a year.

### Collateral

Assets deposited by a borrower to secure a loan. In Magni Finance, collateral is deposited into Cauldrons and used to generate yield while securing the borrowed mBTC.

### Collateralization Ratio

The ratio of collateral value to debt value. For example, if you deposit $150 worth of ETH and borrow $100 worth of mBTC, your collateralization ratio is 150%.

### Liquidation

The process of selling a borrower's collateral when their position becomes under-collateralized. This protects lenders from defaults and maintains protocol solvency.

### Liquidation Multiplier

A bonus percentage paid to liquidators for performing liquidations. This incentivizes third parties to maintain protocol health by liquidating risky positions.

### Oracle

A service that provides external data (typically price feeds) to smart contracts. Magni Finance uses oracles to determine collateral values for liquidation calculations.

### Over-collateralized

A loan where the collateral value exceeds the debt value. Magni Finance requires over-collateralization to protect against price volatility and ensure loans remain backed.

### Slippage

The difference between the expected price of a transaction and the actual executed price. This typically occurs in decentralized exchanges due to market movement or insufficient liquidity.

### Total Value Locked (TVL)

The total dollar value of assets deposited in a DeFi protocol. For Magni Finance, this includes all collateral deposited across all Cauldrons.

### Yield

Returns generated from holding or staking assets. In Magni Finance, deposited collateral earns yield through various strategies while also serving as loan collateral.

## Technical Terms

### ERC-20

A technical standard for fungible tokens on Ethereum. MagniBTC and all collateral tokens implement this standard.

### ERC-4626

A standard for tokenized vault contracts that accept deposits and issue shares representing the depositor's claim on underlying assets.

### EIP-712

A standard for hashing and signing typed structured data. Magni Finance Account contracts support EIP-712 for meta-transactions and gasless operations.

### Meta-transaction

A transaction that is signed by a user but submitted and paid for by another party (relayer). This enables gasless transactions for users.

### Proxy Pattern

A design pattern where a proxy contract delegates calls to an implementation contract. This allows for upgradeable smart contracts while maintaining persistent addresses.

### Rebase

A mechanism used in the BoringMath library to track elastic (total amount) and base (shares) values separately, allowing for efficient interest accrual calculations.

### Reentrancy Guard

A security pattern that prevents a function from being called recursively, protecting against reentrancy attacks.

## Mathematical Terms

### Basis Points (bps)

A unit of measure equal to 0.01%. For example, 100 basis points equals 1%. Used to express interest rates and fees precisely.

### Interest Per Second

The way interest rates are calculated in Magni Finance. Annual rates are converted to per-second rates for continuous compounding.

### Precision

The number of decimal places used in calculations. Magni Finance uses various precision levels:

- Exchange rates: 1e18 precision
- Liquidation multiplier: 1e5 precision
- Borrow opening fee: 1e5 precision

### Wei

The smallest unit of Ether (1 ETH = 10^18 wei). Smart contracts typically work with wei amounts rather than decimal ETH values.

## Ecosystem Terms

### Boring Crypto

The development team behind the BoringMath library and other DeFi primitives used in Magni Finance. Their libraries provide battle-tested mathematical operations.

### Chainlink

A decentralized oracle network that provides price feeds and other external data to smart contracts. Magni Finance integrates with Chainlink for price oracles.

### PancakeSwap

A decentralized exchange on BNB Chain. Magni Finance includes Smart Chef adapters for PancakeSwap yield farming integration.

### Yearn Finance

A yield optimization protocol with ERC4626-compatible vaults. Magni Finance can integrate with Yearn vaults through ERC4626 adapters.

## Security Terms

### Access Control

Mechanisms that determine which addresses can call specific functions. Magni Finance implements multiple layers of access control for enhanced security.

### Blacklist

A list of addresses or function signatures that are prohibited from being called. Used in Call Policy for security.

### Multi-signature (Multisig)

A security mechanism requiring multiple signatures to execute transactions. Often used for protocol governance and treasury management.

### Solvency Check

A verification that an account's collateral value remains above the minimum required ratio after an operation. Prevents users from creating under-collateralized positions.

### Whitelist

A list of approved addresses or function signatures that are permitted. Magni Finance uses whitelisting to control which functions Account contracts can call.

## Gas and Performance Terms

### Gas

The unit of computational work required to execute operations on Ethereum. Users pay gas fees in ETH to have their transactions processed.

### Gas Optimization

Techniques to reduce the gas cost of smart contract operations, making transactions cheaper for users.

### Batch Operation

Combining multiple operations into a single transaction to reduce gas costs and improve efficiency.

## Governance Terms

### DAO (Decentralized Autonomous Organization)

An organization governed by smart contracts and token holders rather than traditional management structures.

### Governance Token

A token that gives holders voting rights in protocol decisions. While Magni Finance doesn't currently have a governance token, it's a common DeFi pattern.

### Timelock

A smart contract that delays the execution of governance decisions, giving users time to react to proposed changes.

---

_This glossary is regularly updated to reflect new terms and concepts as the Magni Finance protocol evolves. For the most current technical specifications, refer to the contract documentation._
