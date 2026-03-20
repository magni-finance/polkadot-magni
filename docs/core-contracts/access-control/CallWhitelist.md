# CallWhitelist Contract

- [Overview](#overview)
  - [Security Model](#security-model)
- [Technical Specification](#technical-specification)
  - [Contract Inheritance](#contract-inheritance)
  - [State Variables](#state-variables)
  - [Data Types](#data-types)
    - [AllowedTypes Enum](#allowedtypes-enum)
- [Core Functions](#core-functions)
  - [Initialization](#initialization)
    - [initialize](#initialize)
  - [Whitelist Management](#whitelist-management)
    - [setWhitelisted](#setwhitelisted)
    - [setWhitelistedArray](#setwhitelistedarray)
  - [Validation](#validation)
    - [isAllowed](#isallowed)
- [Usage Patterns](#usage-patterns)
  - [Function Whitelisting](#function-whitelisting)
  - [Validation Queries](#validation-queries)
- [Common Whitelisting Patterns](#common-whitelisting-patterns)
  - [ERC20 Token Operations](#erc20-token-operations)
  - [Cauldron Operations](#cauldron-operations)
  - [Strategy Adapter Operations](#strategy-adapter-operations)
- [Security Considerations](#security-considerations)
  - [Access Control](#access-control)
  - [Permission Levels](#permission-levels)
  - [Attack Vectors](#attack-vectors)
  - [Mitigation Strategies](#mitigation-strategies)
- [Testing Patterns](#testing-patterns)
  - [Permission Testing](#permission-testing)
  - [Integration Testing](#integration-testing)
  - [Batch Operations Testing](#batch-operations-testing)
- [Best Practices](#best-practices)
  - [Whitelisting Strategy](#whitelisting-strategy)
  - [Permission Assignment](#permission-assignment)
  - [Operational Security](#operational-security)

The CallWhitelist contract implements the access control system for Magni Finance account interactions. It maintains a whitelist of approved function signatures and provides validation services to ensure accounts only execute authorized operations.

**Contract Location**: `packages/contracts/contracts/call-policy/CallWhitelist.sol` **Solidity Version**: ^0.8.20 **License**: MIT

## Overview

The CallWhitelist serves as the security gatekeeper for the Magni Finance account system. Before any external function call is executed through an Account contract, it must be validated through this whitelist system. This provides a crucial security layer that prevents malicious or unauthorized operations.

### Security Model

The CallWhitelist implements a three-tier validation system:

1. **NONE (0)**: Function is not allowed, calls are rejected immediately
2. **BASIC (1)**: Function is allowed, no additional checks required
3. **CHECK_SOLVENCY (2)**: Function is allowed, but account solvency must be verified afterward

## Technical Specification

### Contract Inheritance

```solidity
contract CallWhitelist is Initializable, OwnableUpgradeable, ICallPolicy
```

**Inherited Features**:

- Upgradeable proxy pattern with initialization
- Owner-based access control for whitelist management
- ICallPolicy interface compliance

### State Variables

```solidity
IRegistry public registry;  // Protocol registry reference
mapping(address => mapping(bytes4 => AllowedTypes)) public _whitelisted;  // target => selector => permission level
```

### Data Types

#### AllowedTypes Enum

```solidity
enum AllowedTypes {
    NONE,            // 0: Not allowed
    BASIC,           // 1: Allowed without checks
    CHECK_SOLVENCY   // 2: Allowed with solvency verification
}
```

## Core Functions

### Initialization

#### initialize

```solidity
function initialize(IRegistry _registry, address _owner) public initializer
```

**Purpose**: Initialize the whitelist with registry reference and owner **Access**: Initializer (one-time only) **Parameters**:

- `_registry`: Protocol registry contract address
- `_owner`: Address that will own the whitelist contract

### Whitelist Management

#### setWhitelisted

```solidity
function setWhitelisted(address target, bytes4 selector, AllowedTypes value) public onlyOwner
```

**Purpose**: Set permission level for a specific function signature **Access**: Owner only **Parameters**:

- `target`: Contract address where function is located
- `selector`: 4-byte function signature
- `value`: Permission level (NONE, BASIC, or CHECK_SOLVENCY)

**Events**: Emits `Whitelisted(target, selector, value)`

#### setWhitelistedArray

```solidity
function setWhitelistedArray(address target, bytes4[] calldata selectors, AllowedTypes value) public onlyOwner
```

**Purpose**: Batch set permission level for multiple function signatures **Access**: Owner only **Parameters**:

- `target`: Contract address where functions are located
- `selectors`: Array of 4-byte function signatures
- `value`: Permission level to apply to all selectors

**Efficiency**: Gas-optimized for bulk whitelist updates

### Validation

#### isAllowed

```solidity
function isAllowed(
    address target,
    bytes4 selector
) external view returns (address[] memory cauldrons, AllowedTypes allowed)
```

**Purpose**: Check if a function call is allowed and get associated cauldrons **Access**: Public view **Parameters**:

- `target`: Contract address being called
- `selector`: 4-byte function signature being called

**Returns**:

- `cauldrons`: Array of cauldron addresses associated with the target
- `allowed`: Permission level for the function

**Logic**:

- Queries registry for cauldrons associated with target
- Returns whitelist permission level for the function signature

## Usage Patterns

### Function Whitelisting

**Single Function Whitelisting**:

```typescript
const callPolicy = new ethers.Contract(callPolicyAddress, CallPolicyABI, signer);

// Allow basic ERC20 transfer
await callPolicy.setWhitelisted(
  tokenAddress,
  ethers.id('transfer(address,uint256)').slice(0, 10), // 4-byte selector
  1, // BASIC
);
```

**Batch Whitelisting**:

```typescript
const selectors = [
  ethers.id('transfer(address,uint256)').slice(0, 10),
  ethers.id('approve(address,uint256)').slice(0, 10),
  ethers.id('transferFrom(address,address,uint256)').slice(0, 10),
];

await callPolicy.setWhitelistedArray(tokenAddress, selectors, 1); // BASIC
```

**Solvency Check Requirements**:

```typescript
// Functions that affect account health require solvency checks
await callPolicy.setWhitelisted(
  cauldronAddress,
  ethers.id('borrow(uint256)').slice(0, 10),
  2, // CHECK_SOLVENCY
);
```

### Validation Queries

**Check Function Permission**:

```typescript
const [cauldrons, allowedType] = await callPolicy.isAllowed(targetContract, functionSelector);

switch (allowedType) {
  case 0: // NONE
    throw new Error('Function not allowed');
  case 1: // BASIC
    console.log('Function allowed without additional checks');
    break;
  case 2: // CHECK_SOLVENCY
    console.log('Function allowed with solvency verification');
    break;
}
```

**Integration with Account Execution**:

```typescript
// This validation happens automatically in Account.execute()
try {
  await account.execute(target, value, data);
} catch (error) {
  if (error.message.includes('NotAllowedFunction')) {
    console.log('Function needs to be whitelisted');
  } else if (error.message.includes('NotSolvent')) {
    console.log('Account health check failed');
  }
}
```

## Common Whitelisting Patterns

### ERC20 Token Operations

```typescript
// Basic ERC20 functions typically don't need solvency checks
const erc20Selectors = [
  'transfer(address,uint256)',
  'approve(address,uint256)',
  'transferFrom(address,address,uint256)',
].map((sig) => ethers.id(sig).slice(0, 10));

await callPolicy.setWhitelistedArray(tokenAddress, erc20Selectors, 1); // BASIC
```

### Cauldron Operations

```typescript
// Debt-affecting operations require solvency checks
const cauldronSelectors = [
  { sig: 'addCollateral(uint256)', level: 1 }, // BASIC
  { sig: 'removeCollateral(uint256)', level: 2 }, // CHECK_SOLVENCY
  { sig: 'borrow(uint256)', level: 2 }, // CHECK_SOLVENCY
  { sig: 'repay(uint256)', level: 1 }, // BASIC
];

for (const { sig, level } of cauldronSelectors) {
  await callPolicy.setWhitelisted(cauldronAddress, ethers.id(sig).slice(0, 10), level);
}
```

### Strategy Adapter Operations

```typescript
// Strategy operations may need different validation levels
await callPolicy.setWhitelisted(
  adapterAddress,
  ethers.id('deposit(uint256,address)').slice(0, 10),
  1, // BASIC - usually safe
);

await callPolicy.setWhitelisted(
  adapterAddress,
  ethers.id('redeem(uint256,address,address)').slice(0, 10),
  2, // CHECK_SOLVENCY - affects collateral
);
```

## Security Considerations

### Access Control

- **Owner Powers**: Can whitelist any function with any permission level
- **No User Override**: Users cannot bypass whitelist restrictions
- **Registry Integration**: Leverages registry for cauldron discovery

### Permission Levels

- **Conservative Default**: Functions are blocked by default (NONE)
- **Graduated Permissions**: Basic operations vs. health-affecting operations
- **Solvency Protection**: Critical functions require health verification

### Attack Vectors

- **Owner Compromise**: Malicious owner could whitelist dangerous functions
- **Function Confusion**: Similar function signatures could be confused
- **Upgrade Attacks**: Contract upgrades could change function behavior

### Mitigation Strategies

- **Multi-signature Ownership**: Use multi-sig for whitelist control
- **Function Verification**: Carefully verify function signatures before whitelisting
- **Regular Audits**: Review whitelist entries for potential issues
- **Time Delays**: Implement timelock for sensitive whitelist changes

## Testing Patterns

### Permission Testing

```typescript
describe('CallWhitelist Permissions', () => {
  it('should enforce permission levels', async () => {
    // Test NONE permission
    const [cauldrons1, allowed1] = await callPolicy.isAllowed(target, selector1);
    expect(allowed1).to.equal(0); // NONE

    // Whitelist function
    await callPolicy.setWhitelisted(target, selector1, 1); // BASIC

    // Test BASIC permission
    const [cauldrons2, allowed2] = await callPolicy.isAllowed(target, selector1);
    expect(allowed2).to.equal(1); // BASIC
  });
});
```

### Integration Testing

```typescript
describe('Account Integration', () => {
  it('should reject non-whitelisted functions', async () => {
    const maliciousCalldata = target.interface.encodeFunctionData('dangerousFunction', []);

    await expect(account.execute(target.address, 0, maliciousCalldata)).to.be.revertedWithCustomError(
      account,
      'NotAllowedFunction',
    );
  });

  it('should allow whitelisted functions', async () => {
    // Whitelist the function
    await callPolicy.setWhitelisted(target.address, target.interface.getSighash('safeFunction'), 1);

    // Should now succeed
    const calldata = target.interface.encodeFunctionData('safeFunction', []);
    await expect(account.execute(target.address, 0, calldata)).to.not.be.reverted;
  });
});
```

### Batch Operations Testing

```typescript
describe('Batch Whitelisting', () => {
  it('should handle batch updates efficiently', async () => {
    const selectors = Array(50)
      .fill(0)
      .map((_, i) => ethers.keccak256(ethers.toUtf8Bytes(`function${i}()`)).slice(0, 10));

    const tx = await callPolicy.setWhitelistedArray(target, selectors, 1);
    const receipt = await tx.wait();

    // Verify all functions were whitelisted
    for (const selector of selectors) {
      const [, allowed] = await callPolicy.isAllowed(target, selector);
      expect(allowed).to.equal(1);
    }
  });
});
```

## Best Practices

### Whitelisting Strategy

- **Principle of Least Privilege**: Only whitelist necessary functions
- **Regular Reviews**: Periodically audit whitelisted functions
- **Documentation**: Document why each function is whitelisted
- **Testing**: Thoroughly test whitelisted function interactions

### Permission Assignment

- **Basic for Reads**: View functions typically need BASIC permission
- **Solvency for Writes**: State-changing functions often need CHECK_SOLVENCY
- **None by Default**: Keep restrictive default for unknown functions

### Operational Security

- **Multi-sig Control**: Use multi-signature wallets for whitelist management
- **Change Logging**: Monitor whitelist changes through events
- **Emergency Procedures**: Have plans for whitelist emergencies
- **Version Control**: Track whitelist configurations across deployments

---

_The CallWhitelist contract is fundamental to Magni Finance's security model, providing the critical access control layer that protects user accounts from unauthorized or malicious function calls._
