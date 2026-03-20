# MagniBTC Token Contract

- [Overview](#overview)
  - [Key Properties](#key-properties)
- [Technical Specification](#technical-specification)
  - [Contract Inheritance](#contract-inheritance)
  - [State Variables](#state-variables)
  - [Access Control](#access-control)
    - [onlyCauldron Modifier](#onlycauldron-modifier)
- [Core Functions](#core-functions)
  - [Initialization](#initialization)
    - [initialize](#initialize)
  - [Token Operations](#token-operations)
    - [mint](#mint)
    - [burn](#burn)
    - [burnFrom](#burnfrom)
  - [View Functions](#view-functions)
    - [decimals](#decimals)
- [Integration Examples](#integration-examples)
  - [Cauldron Integration](#cauldron-integration)
  - [Frontend Integration](#frontend-integration)
- [Security Model](#security-model)
  - [Controlled Minting](#controlled-minting)
  - [Burn Permissions](#burn-permissions)
  - [Access Control Layers](#access-control-layers)
- [Economic Properties](#economic-properties)
  - [Supply Dynamics](#supply-dynamics)
  - [Price Stability Mechanisms](#price-stability-mechanisms)
- [Testing Patterns](#testing-patterns)
  - [Access Control Testing](#access-control-testing)
  - [Token Mechanics Testing](#token-mechanics-testing)
- [Upgrade Considerations](#upgrade-considerations)
  - [Storage Layout](#storage-layout)
  - [Migration Planning](#migration-planning)
- [Deployment Configuration](#deployment-configuration)
  - [Network-Specific Parameters](#network-specific-parameters)
  - [Registry Integration](#registry-integration)

The MagniBTC (mBTC) contract is the primary debt token of the Magni Finance protocol. It implements a controlled-minting ERC20 token that can only be minted by authorized cauldron contracts and burned by token holders.

- **Contract Location**: `packages/contracts/contracts/token/MagniBTC.sol`
- **Solidity Version**: ^0.8.0
- **License**: MIT

## Overview

MagniBTC represents debt in the Magni Finance system. When users borrow against their collateral, mBTC tokens are minted to their account. When they repay their debt, the corresponding mBTC tokens are burned, reducing the total supply.

### Key Properties

- **Symbol**: mBTC
- **Name**: MagniBTC
- **Decimals**: Configurable (typically 18)
- **Total Supply**: Dynamic based on protocol debt
- **Access Control**: Registry-based cauldron authorization

## Technical Specification

### Contract Inheritance

```solidity
contract MagniBTC is IMagniBTC, OwnableUpgradeable, ERC20Upgradeable
```

**Inherited Features**:

- Standard ERC20 functionality with upgradeable pattern
- Owner-based access control
- Registry integration for cauldron validation

### State Variables

```solidity
uint8 private _decimals;     // Token decimals
IRegistry public registry;   // Protocol registry for validation
```

### Access Control

#### onlyCauldron Modifier

```solidity
modifier onlyCauldron() {
    require(registry.isCauldron(msg.sender), "MagniBTC: onlyCauldron");
    _;
}
```

**Purpose**: Restricts mint operations to registered cauldron contracts only **Validation**: Uses registry to verify caller is authorized cauldron

## Core Functions

### Initialization

#### initialize

```solidity
function initialize(IRegistry _registry, uint8 __decimals) external initializer
```

**Purpose**: Initialize the token contract with registry and decimal configuration **Access**: Initializer (one-time only) **Parameters**:

- `_registry`: Address of the protocol registry
- `__decimals`: Number of decimal places for the token

**Effects**:

- Sets up ERC20 token with "MagniBTC" name and "mBTC" symbol
- Configures registry reference for access control
- Sets token decimals

### Token Operations

#### mint

```solidity
function mint(address to, uint256 amount) external override onlyCauldron
```

**Purpose**: Mint new mBTC tokens to a specified address **Access**: Authorized cauldrons only **Parameters**:

- `to`: Recipient address for new tokens
- `amount`: Amount of tokens to mint

**Security**:

- Only registered cauldrons can mint tokens
- Prevents unauthorized token creation
- Increases total supply

#### burn

```solidity
function burn(uint256 amount) external override
```

**Purpose**: Burn caller's own tokens **Access**: Public (token holder only) **Parameters**:

- `amount`: Amount of tokens to burn

**Effects**:

- Destroys tokens from caller's balance
- Reduces total supply
- Used for debt repayment

#### burnFrom

```solidity
function burnFrom(address from, uint256 amount) external override
```

**Purpose**: Burn tokens from another address (with allowance) **Access**: Public (with valid allowance) **Parameters**:

- `from`: Address to burn tokens from
- `amount`: Amount of tokens to burn

**Requirements**:

- Caller must have sufficient allowance (unless burning own tokens)
- Target address must have sufficient balance

### View Functions

#### decimals

```solidity
function decimals() public view override returns (uint8)
```

**Purpose**: Return the number of decimal places for the token **Returns**: Configured decimal places (typically 18)

## Integration Examples

### Cauldron Integration

**Minting on Borrow**:

```solidity
// In cauldron contract
function borrow(address to, uint256 amount) external {
    // ... validation and collateral checks ...

    // Mint mBTC to borrower
    mbtc.mint(to, amount);

    // ... update internal accounting ...
}
```

**Burning on Repay**:

```solidity
// In cauldron contract
function repay(address from, uint256 amount) external {
    // Transfer mBTC from user to cauldron
    mbtc.transferFrom(from, address(this), amount);

    // Burn the received tokens
    mbtc.burn(amount);

    // ... update debt accounting ...
}
```

### Frontend Integration

**Check User Balance**:

```typescript
const mbtcContract = new ethers.Contract(mbtcAddress, MagniBTCABI, provider);
const userBalance = await mbtcContract.balanceOf(userAddress);
console.log(`User mBTC balance: ${ethers.formatUnits(userBalance, 18)}`);
```

**Approve for Repayment**:

```typescript
// User approves cauldron to burn their mBTC
const approveTx = await mbtcContract.approve(cauldronAddress, repayAmount);
await approveTx.wait();

// Cauldron can now burn user's mBTC for debt repayment
const repayTx = await cauldronContract.repay(repayAmount);
await repayTx.wait();
```

**Monitor Token Events**:

```typescript
// Listen for minting events
mbtcContract.on('Transfer', (from, to, value, event) => {
  if (from === ethers.ZeroAddress) {
    console.log(`mBTC minted: ${ethers.formatUnits(value, 18)} to ${to}`);
  }
});

// Listen for burning events
mbtcContract.on('Transfer', (from, to, value, event) => {
  if (to === ethers.ZeroAddress) {
    console.log(`mBTC burned: ${ethers.formatUnits(value, 18)} from ${from}`);
  }
});
```

## Security Model

### Controlled Minting

- **Registry Validation**: Only cauldrons registered in the protocol registry can mint
- **No Owner Minting**: Even the contract owner cannot mint tokens directly
- **Transparent Supply**: All minting tied to actual debt creation in cauldrons

### Burn Permissions

- **Self Burn**: Any token holder can burn their own tokens
- **Authorized Burn**: Third parties can burn with proper allowance
- **Cauldron Integration**: Cauldrons can burn tokens as part of debt repayment

### Access Control Layers

1. **Registry Level**: Cauldron authorization in protocol registry
2. **Contract Level**: onlyCauldron modifier enforcement
3. **Token Level**: Standard ERC20 allowance mechanisms

## Economic Properties

### Supply Dynamics

- **Elastic Supply**: Total supply increases with borrowing, decreases with repayment
- **Backed by Collateral**: Each mBTC is backed by over-collateralized positions
- **No Inflation**: No arbitrary token creation or inflationary mechanisms

### Price Stability Mechanisms

- **Overcollateralization**: All mBTC backed by excess collateral value
- **Liquidation Protection**: Undercollateralized positions are liquidated
- **Redemption Rights**: Token holders can always repay debt to reduce supply

## Testing Patterns

### Access Control Testing

```typescript
describe('MagniBTC Access Control', () => {
  it('should only allow cauldrons to mint', async () => {
    await expect(mbtc.connect(user).mint(user.address, ethers.parseEther('1'))).to.be.revertedWith(
      'MagniBTC: onlyCauldron',
    );
  });

  it('should allow authorized cauldrons to mint', async () => {
    await registry.updateCauldron(cauldron.address, true);

    await expect(mbtc.connect(cauldronSigner).mint(user.address, ethers.parseEther('1'))).to.not.be.reverted;
  });
});
```

### Token Mechanics Testing

```typescript
describe('MagniBTC Token Mechanics', () => {
  it('should mint and burn correctly', async () => {
    const mintAmount = ethers.parseEther('100');

    // Mint tokens
    await mbtc.connect(cauldronSigner).mint(user.address, mintAmount);
    expect(await mbtc.balanceOf(user.address)).to.equal(mintAmount);
    expect(await mbtc.totalSupply()).to.equal(mintAmount);

    // Burn tokens
    await mbtc.connect(user).burn(mintAmount);
    expect(await mbtc.balanceOf(user.address)).to.equal(0);
    expect(await mbtc.totalSupply()).to.equal(0);
  });
});
```

## Upgrade Considerations

### Storage Layout

- Uses OpenZeppelin upgradeable patterns
- Maintains compatibility with standard ERC20 storage
- Registry reference can be updated through owner functions

### Migration Planning

- Token balances persist across upgrades
- Registry validation logic can be enhanced
- Additional features can be added without breaking existing functionality

## Deployment Configuration

### Network-Specific Parameters

```typescript
// Example deployment configuration
const deployConfig = {
  name: 'MagniBTC',
  symbol: 'mBTC',
  decimals: 18,
  registry: registryAddress,
};

const mbtc = await deployProxy('MagniBTC', [deployConfig.registry, deployConfig.decimals]);
```

### Registry Integration

```typescript
// Post-deployment registry setup
await registry.setMagniBTC(mbtc.address);

// Verify integration
const registryMbtc = await registry.mbtc();
console.log(`Registry mBTC reference: ${registryMbtc}`);
```

---

_The MagniBTC token is central to Magni Finance's lending mechanics, providing a secure and controlled debt representation that maintains protocol integrity through registry-based access control._
