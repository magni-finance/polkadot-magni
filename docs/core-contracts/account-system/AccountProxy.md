# AccountProxy Contract

- [Overview](#overview)
  - [Key Benefits](#key-benefits)
- [Technical Specification](#technical-specification)
  - [Proxy Pattern](#proxy-pattern)
  - [Deployment Process](#deployment-process)
- [Implementation Details](#implementation-details)
  - [Constructor](#constructor)
  - [Call Delegation](#call-delegation)
- [Usage Patterns](#usage-patterns)
  - [Account Creation](#account-creation)
  - [Version Upgrades](#version-upgrades)
  - [Direct Interaction](#direct-interaction)
- [Security Considerations](#security-considerations)
  - [Immutable Factory Reference](#immutable-factory-reference)
  - [Storage Isolation](#storage-isolation)
  - [Upgrade Safety](#upgrade-safety)
- [Gas Analysis](#gas-analysis)
  - [Deployment Costs](#deployment-costs)
  - [Execution Overhead](#execution-overhead)
  - [Trade-off Analysis](#trade-off-analysis)
- [Development Patterns](#development-patterns)
  - [Interface Consistency](#interface-consistency)
  - [Event Handling](#event-handling)
  - [Error Propagation](#error-propagation)
- [Testing Considerations](#testing-considerations)
  - [Proxy Behavior Testing](#proxy-behavior-testing)
  - [Upgrade Testing](#upgrade-testing)
- [Best Practices](#best-practices)
  - [Proxy Interaction](#proxy-interaction)
  - [Storage Management](#storage-management)
  - [Version Management](#version-management)

The AccountProxy contract implements a minimal proxy pattern that delegates all calls to the Account implementation contract. This design enables upgradeable user accounts while maintaining persistent addresses and minimizing deployment costs.

**Contract Location**: `packages/contracts/contracts/account/AccountProxy.sol` **Solidity Version**: 0.8.23 **License**: UNLICENSED

## Overview

The AccountProxy uses the EIP-1167 minimal proxy pattern to create lightweight proxies that forward all function calls to a shared implementation contract. This approach significantly reduces gas costs for account creation while enabling upgradeability.

### Key Benefits

- **Low Gas Costs**: ~50,000 gas deployment vs. ~2M gas for full contract
- **Persistent Address**: Account address remains constant across upgrades
- **Shared Logic**: All accounts share the same implementation code
- **Version Management**: Supports individual account implementation upgrades

## Technical Specification

### Proxy Pattern

The AccountProxy implements the beacon proxy pattern where each proxy can point to different implementation versions:

```solidity
// Storage slots for proxy data
bytes32 internal constant BEACON_SLOT = bytes32(uint256(keccak256("eip1967.proxy.beacon")) - 1);
bytes32 internal constant ACCOUNT_VERSION_SLOT = bytes32(uint256(keccak256("magni.account.version")) - 1);
```

### Deployment Process

1. **Factory Call**: AccountFactory deploys new AccountProxy
2. **Initialization**: Proxy calls implementation's initialize function
3. **Storage Setup**: Version and beacon slots are configured
4. **Ownership**: Account ownership is set to the user's EOA

## Implementation Details

### Constructor

```solidity
constructor(address _factory, uint256 _version)
```

**Parameters**:

- `_factory`: Address of the AccountFactory that created this proxy
- `_version`: Initial implementation version to use

**Process**:

- Sets beacon slot to factory address
- Sets version slot to specified version
- Delegates initialization call to implementation

### Call Delegation

All function calls are automatically delegated to the current implementation contract through the proxy's fallback function. The implementation address is resolved by:

1. Reading version from storage slot
2. Querying AccountFactory for implementation address
3. Delegating call to resolved implementation

## Usage Patterns

### Account Creation

```typescript
// Factory creates proxy and initializes
const tx = await accountFactory.createAccount(userAddress);
const receipt = await tx.wait();

// Proxy address is deterministic and persistent
const accountProxy = receipt.logs[0].args.account;
```

### Version Upgrades

```typescript
// User initiates upgrade through proxy
const account = new ethers.Contract(accountProxy, AccountABI, signer);
await account.upgrade(newVersion);

// Proxy now delegates to new implementation
```

### Direct Interaction

```typescript
// All calls go through proxy to implementation
const account = new ethers.Contract(accountProxy, AccountABI, signer);
await account.execute(target, value, data); // Calls implementation.execute()
```

## Security Considerations

### Immutable Factory Reference

- Factory address is set in constructor and cannot be changed
- Prevents unauthorized implementation updates
- Ensures version resolution always uses correct factory

### Storage Isolation

- Each proxy maintains its own storage
- Implementation contract cannot access proxy storage directly
- State changes are isolated between accounts

### Upgrade Safety

- Only account owner can initiate upgrades
- Implementation addresses must be registered in factory
- Invalid upgrades are rejected at the proxy level

## Gas Analysis

### Deployment Costs

- **AccountProxy**: ~50,000 gas
- **Full Account Contract**: ~2,000,000 gas
- **Savings**: 97.5% reduction in deployment gas

### Execution Overhead

- **Direct Call**: 21,000 gas base cost
- **Proxy Call**: 23,500 gas base cost
- **Overhead**: ~2,500 gas per call (11.9% increase)

### Trade-off Analysis

The proxy pattern trades a small execution overhead for massive deployment savings and upgradeability benefits.

## Development Patterns

### Interface Consistency

```typescript
// Proxy appears identical to implementation
const account = new ethers.Contract(proxyAddress, AccountABI, signer);

// All Account interface methods available
await account.execute(target, value, data);
await account.deposit(adapter, assets, recipient);
await account.upgrade(version);
```

### Event Handling

```typescript
// Events are emitted from proxy address
account.on('SomeEvent', (param1, param2, event) => {
  console.log(`Event from ${event.address}`); // Shows proxy address
});
```

### Error Propagation

```typescript
try {
  await account.execute(target, value, data);
} catch (error) {
  // Error originates from implementation but appears to come from proxy
  console.log(error.message); // "NotAllowedFunction" from implementation
}
```

## Testing Considerations

### Proxy Behavior Testing

```typescript
describe('AccountProxy', () => {
  it('should delegate calls to implementation', async () => {
    const proxy = await deployAccountProxy(factory.address, 1);
    const account = await ethers.getContractAt('Account', proxy.address);

    // Call through proxy
    await account.execute(target.address, 0, data);

    // Verify implementation received the call
    expect(await target.callCount()).to.equal(1);
  });
});
```

### Upgrade Testing

```typescript
describe('Account Upgrades', () => {
  it('should upgrade to new implementation', async () => {
    // Deploy new implementation
    const newImpl = await deployAccountV2();
    await factory.addAccountImplementation(2, newImpl.address);

    // Upgrade account
    await account.upgrade(2);

    // Verify new functionality available
    expect(await account.version()).to.equal(2);
  });
});
```

## Best Practices

### Proxy Interaction

- Always use implementation ABI when creating contract instances
- Handle proxy-specific events and errors appropriately
- Test upgrade paths thoroughly before production deployment

### Storage Management

- Be careful with storage layout changes in implementation upgrades
- Use storage gaps to reserve space for future variables
- Document storage slots used by proxy vs implementation

### Version Management

- Implement proper version validation in upgrades
- Maintain backwards compatibility where possible
- Test migration paths between all supported versions

---

_The AccountProxy contract is crucial for Magni Finance's user experience, providing cost-effective account creation and seamless upgradeability while maintaining security and functionality._
