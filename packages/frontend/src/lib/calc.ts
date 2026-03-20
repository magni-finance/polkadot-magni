import { RebaseBigNumber } from '@IHB1-Foundation/magni-common';
import BigNumber from 'bignumber.js';

/**
 * @notice Calculate the collateral ratio of a user's position.
 * @param userCollateralAmount Collateral token amount that user deposited in Account
 * @param userBorrowAmount Debt token amount that user have borrowed from Cauldron (not borrow part)
 * @param exchangeRate Debt token to collateral token exchange rate
 * @returns Collateral ratio in percentage
 */
export function calculateCollateralRatio(
  userCollateralAmount: BigNumber,
  userBorrowAmount: BigNumber,
  exchangeRate: BigNumber,
): BigNumber {
  const collateralAmountInDebtToken = userCollateralAmount.dividedBy(exchangeRate);
  const collateralRatio = userBorrowAmount.dividedBy(collateralAmountInDebtToken).multipliedBy(100);
  return collateralRatio;
}

/**
 * @notice Calculate the amount of collateral that can be withdrawn by the user.
 * @dev Applies a 99.9% safety factor to prevent liquidation due to rounding errors.
 * @param userCollateralAmount Collateral token amount that user deposited in Account
 * @param userBorrowAmount Debt token amount that user have borrowed from Cauldron
 * @param exchangeRate Debt token to collateral token exchange rate
 * @param cauldronCollaterizationRate Cauldron's collateralization rate (Cauldron#COLLATERIZATION_RATE, 0 to 1)
 * @param collateralTokenDecimals Collateral token decimals
 * @returns Withdrawable collateral amount (in collateral token)
 */
export function calculateMaxWithdraw(
  userCollateralAmount: BigNumber,
  userBorrowAmount: BigNumber,
  exchangeRate: BigNumber,
  cauldronCollaterizationRate: BigNumber,
  collateralTokenDecimals: number,
): BigNumber {
  // If no debt, user can withdraw everything
  if (userBorrowAmount.isZero()) {
    return truncateUnderDecimals(userCollateralAmount, collateralTokenDecimals);
  }

  // Calculate minimum collateral needed to maintain the liquidation ratio
  // Formula: minCollateral = (userBorrowAmount * exchangeRate) / collaterizationRate
  const collateralAmountToMaintain = userBorrowAmount.multipliedBy(exchangeRate).dividedBy(cauldronCollaterizationRate);

  // Apply a 99.9% safety factor to keep slightly below the liquidation threshold
  // This prevents liquidation due to rounding errors or minor price fluctuations
  const safetyFactor = new BigNumber(0.999);
  const withdrawableAmount = userCollateralAmount.minus(collateralAmountToMaintain).multipliedBy(safetyFactor);

  // Ensure we don't return negative values
  if (withdrawableAmount.isLessThanOrEqualTo(0)) {
    return new BigNumber(0);
  }

  return truncateUnderDecimals(withdrawableAmount, collateralTokenDecimals);
}

/**
 * @notice Calculate the amount of debt token that can be borrowed by the user.
 * @dev Borrowing the exact max value would trigger NOT_SOLVENT error. So, consider offset (-1 wei).
 * @param userCollateralAmount Collateral token amount that user deposited in Account
 * @param userBorrowAmount Debt token amount that user have borrowed from Cauldron
 * @param exchangeRate Debt token to collateral token exchange rate
 * @param cauldronCollaterizationRate Cauldron's collateralization rate (Cauldron#COLLATERIZATION_RATE, 0 to 1)
 * @param cauldronOpeningFeeRate Cauldron's opening fee rate (Cauldron#BORROW_OPENING_FEE, 0 to 1)
 * @param debtTokenDecimals Debt token decimals
 * @returns Borrowable debt amount (in debt token)
 */
export function calculateMaxBorrow(
  userCollateralAmount: BigNumber,
  userBorrowAmount: BigNumber,
  exchangeRate: BigNumber,
  cauldronCollaterizationRate: BigNumber,
  cauldronOpeningFeeRate: BigNumber,
  debtTokenDecimals: number,
): BigNumber {
  const collateralAmountInDebtToken = userCollateralAmount.dividedBy(exchangeRate);
  const maxBorrowAmount = collateralAmountInDebtToken.multipliedBy(cauldronCollaterizationRate);
  const borrowableAmount = maxBorrowAmount.minus(userBorrowAmount).dividedBy(cauldronOpeningFeeRate.plus(1));

  return truncateUnderDecimals(borrowableAmount, debtTokenDecimals);
}

function truncateUnderDecimals(v: BigNumber, decimals: number): BigNumber {
  const decimalError = v.modulo(BigNumber(10).dividedBy(BigNumber(10).pow(decimals)));
  return v.minus(decimalError);
}
