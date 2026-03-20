export interface StrategyInfo {
  name: string;
  type: string;
  collateralToken: string;
  debtToken: string;
  apr: string;
  tvl: string;
  liquidationRatio: string;
  borrowFee: string;
  interestRate: string;
}

export interface UserPosition {
  collateralDeposited: string;
  debtBorrowed: string;
  liquidationPrice: string;
  availableToBorrow: string;
  availableToWithdraw: string;
  collateralRatio: string;
}
