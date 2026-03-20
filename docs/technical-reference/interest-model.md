# Interest Rate Model

- [Overview](#overview)
- [Mathematical Foundation](#mathematical-foundation)
  - [Per-Second Interest Rate](#per-second-interest-rate)
  - [Compound Interest Formula](#compound-interest-formula)
- [Implementation Details](#implementation-details)
  - [Interest Per Second Calculation](#interest-per-second-calculation)
  - [Interest Rate Examples](#interest-rate-examples)
  - [Rebase Mechanism](#rebase-mechanism)
- [Interest Accrual Process](#interest-accrual-process)
  - [Accrual Function](#accrual-function)
  - [Step-by-Step Process](#step-by-step-process)
- [Fee Distribution](#fee-distribution)
  - [Protocol Fee Structure](#protocol-fee-structure)
  - [Fee Collection](#fee-collection)
- [Mathematical Examples](#mathematical-examples)
  - [Example 1: Simple Interest Accrual](#example-1-simple-interest-accrual)
  - [Example 2: Compound Interest Over Time](#example-2-compound-interest-over-time)
  - [Example 3: Fee Distribution](#example-3-fee-distribution)
- [Interest Rate Configuration](#interest-rate-configuration)
  - [Setting Interest Rates](#setting-interest-rates)
  - [Rate Validation](#rate-validation)
- [Gas Optimization](#gas-optimization)
  - [Lazy Accrual](#lazy-accrual)
  - [Batch Accrual](#batch-accrual)
- [Precision Considerations](#precision-considerations)
  - [Fixed Point Arithmetic](#fixed-point-arithmetic)
  - [Rounding Strategies](#rounding-strategies)
- [Testing and Validation](#testing-and-validation)
  - [Interest Accrual Tests](#interest-accrual-tests)
  - [Fee Distribution Tests](#fee-distribution-tests)
- [Economic Implications](#economic-implications)
  - [Interest Rate Sensitivity](#interest-rate-sensitivity)
  - [Protocol Revenue Model](#protocol-revenue-model)

Magni Finance implements a time-based interest accrual system using the BoringMath rebase library for efficient compound interest calculations. This document details the mathematical formulations and implementation of the interest rate model.

## Overview

The interest model in Magni Finance is designed to:

- Accrue interest continuously over time using per-second rates
- Efficiently handle compound interest through rebase mechanics
- Distribute protocol fees from interest payments
- Maintain precision in calculations across all time scales

## Mathematical Foundation

### Per-Second Interest Rate

Annual Percentage Rates (APR) are converted to per-second rates for continuous accrual:

```
interestPerSecond = (1 + APR)^(1 / SECONDS_PER_YEAR) - 1
```

Where:

- `SECONDS_PER_YEAR = 365.25 * 24 * 60 * 60 = 31,557,600`
- `APR` is the annual percentage rate (e.g., 0.05 for 5%)

### Compound Interest Formula

The total debt grows according to the compound interest formula:

```
newDebt = principal * (1 + interestPerSecond)^timeElapsed
```

For computational efficiency, this is implemented using the rebase mechanism.

## Implementation Details

### Interest Per Second Calculation

The protocol uses a pre-calculated constant for common interest rates:

```solidity
uint64 internal constant ONE_PERCENT_RATE = 317097920;
```

This represents 1% APR converted to per-second rate in fixed-point arithmetic:

```
1% APR = 317,097,920 * 1e-18 per second
```

### Interest Rate Examples

| APR | Interest Per Second | Description               |
| --- | ------------------- | ------------------------- |
| 1%  | 317,097,920         | Conservative lending rate |
| 5%  | 1,585,489,599       | Moderate lending rate     |
| 10% | 3,170,979,198       | Aggressive lending rate   |

### Rebase Mechanism

The protocol uses the BoringMath rebase library to track debt efficiently:

```solidity
struct Rebase {
    uint128 elastic; // Total debt amount (grows with interest)
    uint128 base;    // Total debt shares (fixed until new borrows)
}
```

**Key Properties**:

- `elastic`: Total amount owed by all borrowers (includes accrued interest)
- `base`: Total debt shares representing borrower ownership
- Exchange rate: `elastic / base` (grows as interest accrues)

## Interest Accrual Process

### Accrual Function

```solidity
function accrue() public {
    AccrueInfo memory _accrueInfo = accrueInfo;
    uint256 elapsedTime = block.timestamp - _accrueInfo.lastAccrued;

    if (elapsedTime == 0) return;

    _accrueInfo.lastAccrued = uint64(block.timestamp);

    if (totalBorrow.base == 0) {
        accrueInfo = _accrueInfo;
        return;
    }

    // Calculate interest multiplier
    uint256 extraAmount = (uint256(totalBorrow.elastic) *
        _accrueInfo.INTEREST_PER_SECOND * elapsedTime) / 1e18;

    // Update total debt
    totalBorrow.elastic = totalBorrow.elastic + uint128(extraAmount);

    // Calculate and allocate fees
    uint256 feeAmount = extraAmount / DISTRIBUTION_PART; // 10% to protocol
    accrueInfo.feesEarned += uint128(feeAmount);

    emit LogAccrue(uint128(extraAmount));
    accrueInfo = _accrueInfo;
}
```

### Step-by-Step Process

1. **Calculate Elapsed Time**: `elapsedTime = currentTime - lastAccruedTime`
2. **Calculate Interest**: `interest = debt * interestPerSecond * elapsedTime`
3. **Update Elastic**: `totalBorrow.elastic += interest`
4. **Calculate Fees**: `fees = interest * feePercentage`
5. **Update Timestamp**: `lastAccrued = currentTime`

## Fee Distribution

### Protocol Fee Structure

The protocol collects a percentage of all interest payments:

```solidity
uint256 internal constant DISTRIBUTION_PART = 10;      // 10%
uint256 internal constant DISTRIBUTION_PRECISION = 100; // 100%
```

**Fee Allocation**:

- 10% of interest payments go to protocol treasury
- 90% remains as interest payment to the system
- Fees are collected in the same token (mBTC)

### Fee Collection

```solidity
function withdrawFees() external {
    accrue();

    uint128 _feesEarned = accrueInfo.feesEarned;
    uint128 share = (totalBorrow.base * _feesEarned) / totalBorrow.elastic;

    accrueInfo.feesEarned = 0;
    totalBorrow.base -= share;

    mbtc.mint(feeTo, _feesEarned);
    emit LogWithdrawFees(feeTo, _feesEarned);
}
```

## Mathematical Examples

### Example 1: Simple Interest Accrual

**Setup**:

- Principal: 1000 mBTC
- Interest Rate: 5% APR
- Time Period: 30 days

**Calculation**:

```
interestPerSecond = 1,585,489,599 * 1e-18
timeElapsed = 30 * 24 * 60 * 60 = 2,592,000 seconds
interest = 1000 * 1,585,489,599 * 1e-18 * 2,592,000
interest ≈ 41.10 mBTC
newDebt = 1000 + 41.10 = 1041.10 mBTC
```

### Example 2: Compound Interest Over Time

**Monthly Compounding Simulation**:

```
Month 0: 1000.00 mBTC
Month 1: 1041.10 mBTC (+4.11%)
Month 2: 1083.89 mBTC (+4.11%)
Month 3: 1128.42 mBTC (+4.11%)
...
Year 1: 1512.71 mBTC (51.27% effective rate)
```

### Example 3: Fee Distribution

**Interest Payment**: 100 mBTC

- Protocol Fee: 100 \* 10% = 10 mBTC
- Remaining Interest: 90 mBTC
- Total Debt Increase: 100 mBTC

## Interest Rate Configuration

### Setting Interest Rates

```solidity
function changeInterestRate(uint64 newRate) external onlyOwner {
    accrue();

    uint64 oldRate = accrueInfo.INTEREST_PER_SECOND;
    accrueInfo.INTEREST_PER_SECOND = newRate;

    emit LogInterestChange(oldRate, newRate);
}
```

### Rate Validation

```solidity
require(newRate <= MAX_INTEREST_PER_SECOND, "Rate too high");
require(newRate >= MIN_INTEREST_PER_SECOND, "Rate too low");
```

**Typical Bounds**:

- Minimum: 0.1% APR (31,709,792 per second)
- Maximum: 100% APR (21,979,553,151 per second)

## Gas Optimization

### Lazy Accrual

Interest is only accrued when needed:

- Before user operations (borrow, repay, liquidate)
- During view function calls for accurate data
- When fees are withdrawn

### Batch Accrual

Multiple operations in the same block share accrual:

```solidity
uint256 private lastAccrualBlock;

modifier accrueOnce() {
    if (block.number != lastAccrualBlock) {
        accrue();
        lastAccrualBlock = block.number;
    }
    _;
}
```

## Precision Considerations

### Fixed Point Arithmetic

All calculations use 18-decimal fixed-point arithmetic:

```solidity
uint256 internal constant INTEREST_PRECISION = 1e18;
```

### Rounding Strategies

- Interest calculations round down (favor protocol)
- Fee calculations round up (favor protocol)
- User debt calculations are precise to wei

## Testing and Validation

### Interest Accrual Tests

```typescript
describe("Interest Accrual", () => {
  it("should accrue interest correctly over time", async () => {
    const initialDebt = ethers.parseEther("1000");
    const interestRate = ONE_PERCENT_RATE * 5; // 5% APR
    const timeElapsed = 365 * 24 * 60 * 60; // 1 year

    await cauldron.setInterestRate(interestRate);
    await cauldron.setBorrowAmount(user.address, initialDebt);

    await ethers.provider.send("evm_increaseTime", [timeElapsed]);
    await cauldron.accrue();

    const finalDebt = await cauldron.userDebtAmount(user.address);
    const expectedDebt = (initialDebt * 105n) / 100n; // 5% interest

    expect(finalDebt).to.be.closeTo(expectedDebt, ethers.parseEther("1"));
  });
});
```

### Fee Distribution Tests

```typescript
describe("Fee Distribution", () => {
  it("should distribute fees correctly", async () => {
    const interestAccrued = ethers.parseEther("100");
    const expectedFee = interestAccrued / 10n; // 10%

    await cauldron.accrueInterest(interestAccrued);

    const feesBefore = await cauldron.feesEarned();
    expect(feesBefore).to.equal(expectedFee);

    await cauldron.withdrawFees();

    const feesAfter = await cauldron.feesEarned();
    expect(feesAfter).to.equal(0);

    const protocolBalance = await mbtc.balanceOf(feeTo);
    expect(protocolBalance).to.equal(expectedFee);
  });
});
```

## Economic Implications

### Interest Rate Sensitivity

| Rate Change | Debt Impact (1 Year) | User Behavior                |
| ----------- | -------------------- | ---------------------------- |
| +1% APR     | +1% total cost       | Reduced borrowing demand     |
| +5% APR     | +5% total cost       | Significant demand reduction |
| -1% APR     | -1% total cost       | Increased borrowing demand   |

### Protocol Revenue Model

Protocol revenue scales with:

- Total borrowed amount
- Interest rates
- Time (compound growth)
- Market adoption

**Revenue Formula**:

```
Annual Protocol Revenue = Total Debt × Interest Rate × Fee Percentage × Time
```

---

_The Magni Finance interest model provides predictable, efficient interest accrual while maintaining precision and fairness for all participants._
