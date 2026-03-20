# Registry Contract

- [Overview](#overview)
  - [Key Responsibilities](#key-responsibilities)
- [Technical Specification](#technical-specification)
  - [Contract Inheritance](#contract-inheritance)
  - [State Variables](#state-variables)
    - [Core References](#core-references)
    - [Validation Mappings](#validation-mappings)
    - [Strategy-Cauldron Relationships](#strategy-cauldron-relationships)
    - [Constants](#constants)
  - [Access Control](#access-control)
    - [Modifiers](#modifiers)
- [Core Functions](#core-functions)
  - [Initialization](#initialization)
    - [initialize](#initialize)
  - [Token Management](#token-management)
    - [setMagniBTC](#setmagnibtc)
  - [Cauldron Management](#cauldron-management)
    - [updateCauldron](#updatecauldron)
    - [updateAdapter](#updateadapter)
  - [Discovery Functions](#discovery-functions)
    - [getCauldrons](#getcauldrons)
- [Internal Functions](#internal-functions)
  - [\_addCauldron](#_addcauldron)
  - [\_removeCauldron](#_removecauldron)
- [Events](#events)
- [Integration Examples](#integration-examples)
  - [Frontend Integration](#frontend-integration)
  - [Contract Integration](#contract-integration)
- [Security Considerations](#security-considerations)
  - [Access Control](#access-control-1)
  - [Validation Logic](#validation-logic)
  - [Attack Vectors](#attack-vectors)
  - [Mitigation Strategies](#mitigation-strategies)
- [Testing Patterns](#testing-patterns)
  - [Unit Tests](#unit-tests)
  - [Integration Tests](#integration-tests)
- [Gas Optimization](#gas-optimization)
  - [View Function Optimization](#view-function-optimization)
  - [State Management](#state-management)
- [Upgrade Considerations](#upgrade-considerations)
  - [Storage Layout](#storage-layout)
  - [Interface Stability](#interface-stability)

The Registry contract serves as the central coordination point for all Magni Finance protocol components. It manages relationships between strategies, adapters, cauldrons, and other core contracts while providing validation and discovery services.

- **Contract Location**: `packages/contracts/contracts/registry/Registry.sol`
- **Solidity Version**: 0.8.23
- **License**: UNLICENSED

## Overview

The Registry contract is the cornerstone of Magni Finance's modular architecture. It maintains authoritative mappings of all protocol relationships and serves as the single source of truth for contract validation and discovery.

### Key Responsibilities

1. **Contract Validation**: Validates which contracts are authorized cauldrons and adapters
2. **Relationship Mapping**: Maintains relationships between strategies, adapters, and cauldrons
3. **Discovery Service**: Provides enumeration and lookup services for protocol components
4. **Access Control**: Manages protocol-wide permissions and restrictions

## Technical Specification

### Contract Inheritance

```solidity
contract Registry is IRegistry, Initializable, OwnableUpgradeable
```

**Inherited Contracts**:

- `IRegistry` - Core interface defining registry functionality
- `Initializable` - OpenZeppelin proxy initialization pattern
- `OwnableUpgradeable` - Upgradeable ownership with access control

### State Variables

#### Core References

```solidity
IAccountFactory public override accountFactory;  // User account creation factory
ICallPolicy public override callPolicy;          // Function whitelist validator
IMagniBTC public override mbtc;                  // Protocol debt token
```

#### Validation Mappings

```solidity
mapping(address => bool) public override isCauldron;        // Authorized cauldrons
mapping(address => bool) public override isAdapter;        // Authorized adapters
mapping(address => address) public override adapterToCauldron;  // Adapter -> Cauldron mapping
```

#### Strategy-Cauldron Relationships

```solidity
// Linked list: strategy => cauldron => next cauldron
mapping(address => mapping(address => address)) public strategyToCauldrons;
mapping(address => uint256) public strategyToCauldronsCount;  // Count per strategy
```

#### Constants

```solidity
address internal constant SENTINEL = address(0x1);  // Linked list sentinel value
```

### Access Control

#### Modifiers

```solidity
modifier onlyCauldron() {
    require(isCauldron[msg.sender], "Registry: not cauldron");
    _;
}
```

**Usage**: Restricts function access to registered cauldron contracts only.

## Core Functions

### Initialization

#### initialize

```solidity
function initialize(
    address _owner,
    IAccountFactory _accountFactory,
    ICallPolicy _callPolicy
) external initializer
```

**Purpose**: Initialize the registry with core contract references **Access**: Public (initializer pattern) **Parameters**:

- `_owner`: Address that will own the registry contract
- `_accountFactory`: Reference to the account factory contract
- `_callPolicy`: Reference to the call policy contract

**Effects**:

- Sets up core contract references
- Initializes OpenZeppelin Ownable and UUPS patterns
- Can only be called once due to initializer modifier

### Token Management

#### setMagniBTC

```solidity
function setMagniBTC(IMagniBTC _mbtc) external onlyOwner
```

**Purpose**: Set the MagniBTC token reference (one-time operation) **Access**: Owner only **Parameters**:

- `_mbtc`: Address of the MagniBTC token contract

**Requirements**:

- MagniBTC must not already be set
- Can only be called once

**Effects**:

- Sets the protocol's debt token reference
- Enables cauldrons to mint/burn mBTC tokens

### Cauldron Management

#### updateCauldron

```solidity
function updateCauldron(address cauldron, bool value) external onlyOwner
```

**Purpose**: Add or remove cauldrons from the protocol **Access**: Owner only **Parameters**:

- `cauldron`: Address of the cauldron contract
- `value`: True to add, false to remove

**Validation**:

- Cauldron must have valid adapter and strategy references
- Adapter must not already be registered to another cauldron
- For simple cauldrons: only one allowed per strategy

**Effects**:

- Updates cauldron authorization status
- Manages adapter-cauldron relationships
- Updates strategy-cauldron linked list
- Emits `CauldronUpdated` event

**Internal Logic**:

```solidity
// Extracts cauldron configuration
address adapter = address(ICauldron(cauldron).adapter());
address strategy = address(ICauldron(cauldron).strategy());
bool isSimpleCauldron = address(ICauldron(cauldron).collateral()) == strategy;

// Adds or removes based on value parameter
if (value) _addCauldron(cauldron, strategy, adapter, isSimpleCauldron);
else _removeCauldron(cauldron, strategy, adapter);
```

#### updateAdapter

```solidity
function updateAdapter(address oldAdapter, address newAdapter) external override onlyCauldron
```

**Purpose**: Update adapter address (called by cauldrons during adapter changes) **Access**: Registered cauldrons only **Parameters**:

- `oldAdapter`: Current adapter address
- `newAdapter`: New adapter address

**Requirements**:

- Old adapter must be registered
- New adapter must not be registered
- Caller must be a registered cauldron

**Effects**:

- Transfers adapter registration from old to new address
- Updates adapter-cauldron mapping
- Maintains registry consistency during adapter upgrades

### Discovery Functions

#### getCauldrons

```solidity
function getCauldrons(address target) public view override returns (address[] memory cauldrons)
```

**Purpose**: Get cauldrons associated with a strategy or adapter **Access**: Public view **Parameters**:

- `target`: Address of strategy or adapter

**Return Value**:

- Array of cauldron addresses

**Logic**:

- If target is an adapter: returns single cauldron for that adapter
- If target is a strategy: returns all cauldrons using that strategy
- Traverses linked list for strategy lookups

**Usage Examples**:

```typescript
// Get all cauldrons for a strategy
const strategyCauldrons = await registry.getCauldrons(strategyAddress);

// Get cauldron for an adapter
const adapterCauldron = await registry.getCauldrons(adapterAddress);
```

## Internal Functions

### \_addCauldron

```solidity
function _addCauldron(
    address cauldron,
    address strategy,
    address adapter,
    bool isSimpleCauldron
) internal
```

**Purpose**: Add cauldron to registry with full validation **Validation**:

- Cauldron address validation (not sentinel, zero, or self)
- Adapter not already registered
- No duplicate cauldron for strategy
- Simple cauldrons: only one per strategy allowed

**Effects**:

- Updates strategy-cauldron linked list
- Registers adapter
- Updates adapter-cauldron mapping
- Increments strategy cauldron count

### \_removeCauldron

```solidity
function _removeCauldron(
    address cauldron,
    address strategy,
    address adapter
) internal
```

**Purpose**: Remove cauldron from registry **Effects**:

- Removes from strategy-cauldron linked list
- Unregisters adapter
- Clears adapter-cauldron mapping
- Decrements strategy cauldron count

**Linked List Management**:

```solidity
// Traverses linked list to find and remove cauldron
address prev = SENTINEL;
address current = strategyToCauldrons[strategy][SENTINEL];

while (current != SENTINEL) {
    if (current == cauldron) {
        strategyToCauldrons[strategy][prev] = strategyToCauldrons[strategy][current];
        delete strategyToCauldrons[strategy][current];
        return;
    }
    prev = current;
    current = strategyToCauldrons[strategy][current];
}
```

## Events

```solidity
event CauldronUpdated(address indexed cauldron, bool enabled);
```

**Emitted When**: Cauldron is added to or removed from the protocol **Parameters**:

- `cauldron`: Address of the affected cauldron
- `enabled`: True for addition, false for removal

## Integration Examples

### Frontend Integration

**Check Contract Authorization**:

```typescript
// Validate cauldron authorization
const isAuthorized = await registry.isCauldron(cauldronAddress);

// Validate adapter authorization
const isValidAdapter = await registry.isAdapter(adapterAddress);
```

**Strategy Discovery**:

```typescript
// Get all cauldrons for a strategy
const cauldrons = await registry.getCauldrons(strategyAddress);

// Process each cauldron
for (const cauldron of cauldrons) {
  const cauldronContract = new ethers.Contract(cauldron, CauldronABI, provider);
  const collateralToken = await cauldronContract.collateral();
  // ... process cauldron data
}
```

**Registry Monitoring**:

```typescript
// Listen for cauldron updates
registry.on('CauldronUpdated', (cauldron, enabled, event) => {
  if (enabled) {
    console.log(`New cauldron added: ${cauldron}`);
    // Add to UI
  } else {
    console.log(`Cauldron removed: ${cauldron}`);
    // Remove from UI
  }
});
```

### Contract Integration

**Cauldron Validation in Other Contracts**:

```solidity
// Validate caller is authorized cauldron
modifier onlyCauldron() {
    require(registry.isCauldron(msg.sender), "Not authorized cauldron");
    _;
}
```

**Strategy-Cauldron Discovery**:

```solidity
// Get all cauldrons using a strategy
address[] memory cauldrons = registry.getCauldrons(strategyAddress);

// Iterate through cauldrons
for (uint256 i = 0; i < cauldrons.length; i++) {
    ICauldron cauldron = ICauldron(cauldrons[i]);
    // ... interact with each cauldron
}
```

## Security Considerations

### Access Control

- **Owner Powers**: Can add/remove cauldrons, set core contract references
- **Cauldron Powers**: Can update their own adapter addresses
- **Public Access**: View functions for discovery and validation

### Validation Logic

- **Cauldron Validation**: Ensures cauldrons have valid adapter and strategy references
- **Adapter Uniqueness**: Prevents adapter address conflicts between cauldrons
- **Simple Cauldron Limits**: Restricts simple cauldrons to one per strategy

### Attack Vectors

- **Owner Compromise**: Could authorize malicious cauldrons or remove legitimate ones
- **Cauldron Compromise**: Could potentially update to malicious adapters
- **Front-running**: Registry updates could be front-run for MEV extraction

### Mitigation Strategies

- **Multi-signature Ownership**: Use multi-sig for registry ownership
- **Time Delays**: Implement timelock for critical registry changes
- **Audit Requirements**: Require audits for new cauldrons before registration
- **Emergency Functions**: Implement pause functionality for emergency situations

## Testing Patterns

### Unit Tests

```typescript
describe('Registry', () => {
  it('should add cauldron with valid configuration', async () => {
    await registry.updateCauldron(cauldronAddress, true);

    expect(await registry.isCauldron(cauldronAddress)).to.be.true;
    expect(await registry.isAdapter(adapterAddress)).to.be.true;

    const cauldrons = await registry.getCauldrons(strategyAddress);
    expect(cauldrons).to.include(cauldronAddress);
  });

  it('should prevent duplicate adapters', async () => {
    await registry.updateCauldron(cauldron1, true);

    await expect(registry.updateCauldron(cauldron2WithSameAdapter, true)).to.be.revertedWith(
      'Registry: invalid adapter',
    );
  });
});
```

### Integration Tests

```typescript
describe('Registry Integration', () => {
  it('should coordinate with account factory', async () => {
    const accountFactory = await registry.accountFactory();
    expect(accountFactory).to.equal(accountFactoryAddress);

    const account = await accountFactory.createAccount(userAddress);
    expect(await accountFactory.isAccount(account)).to.be.true;
  });
});
```

## Gas Optimization

### View Function Optimization

- **Linked List Traversal**: O(n) complexity for strategy cauldron lookups
- **Caching Strategy**: Cache results in frontend applications
- **Pagination**: Implement pagination for large cauldron sets

### State Management

- **Packed Storage**: Use packed structs for related data
- **Event Indexing**: Properly index events for efficient filtering
- **Batch Operations**: Support batch updates for multiple cauldrons

## Upgrade Considerations

### Storage Layout

- **Storage Gaps**: Reserved slots for future variables
- **Migration Planning**: Consider data migration for major upgrades
- **Version Compatibility**: Maintain backwards compatibility where possible

### Interface Stability

- **View Functions**: Maintain stable view function signatures
- **Event Definitions**: Avoid breaking changes to event structures
- **Access Patterns**: Preserve existing access control patterns

---

_The Registry contract is foundational to Magni Finance's security and modularity. All protocol interactions flow through registry validation, making it critical for system integrity._
