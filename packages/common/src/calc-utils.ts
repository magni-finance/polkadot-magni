/* eslint-disable @typescript-eslint/no-unused-vars */
import { parseUnits } from 'ethers';

import { Rebase } from './rebase-utils';

export function calculateLiquidateExchangeRate(
  userBorrowPart: bigint,
  userShares: bigint,
  shareToAssetsPrice: bigint,
  exchangeRate: bigint,
  totalBorrow: Rebase,
  COLLATERIZATION_RATE: bigint,
  opts?: {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    EXCHANGE_RATE_PRECISION?: bigint;
    // eslint-disable-next-line @typescript-eslint/naming-convention
    COLLATERIZATION_RATE_PRECISION?: bigint;
  },
) {
  // const EXCHANGE_RATE_PRECISION = opts?.EXCHANGE_RATE_PRECISION ?? parseUnits('1', 10);
  // const COLLATERIZATION_RATE_PRECISION = opts?.EXCHANGE_RATE_PRECISION ?? parseUnits('1', 10);
}
