/**
 * Hooks for input DOM element
 */
import { parseUnits } from 'viem';

import BigNumber from 'bignumber.js';
import React, { useState } from 'react';

export function useTokenAmountInput(decimals: number, maxBN: BigNumber) {
  const [raw, setRaw] = useState(() => '');

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/,/g, '');
    if (!/^\d*\.?\d*$/.test(rawValue)) return;

    setRaw(rawValue);
  };

  const reset = () => {
    setRaw('');
  };

  let BN = new BigNumber(raw.replace(/,/g, ''));
  if (BN.isNaN()) BN = new BigNumber(0);
  if (BN.isGreaterThan(maxBN)) BN = maxBN;
  const BI = parseUnits(BN.toFixed(decimals), decimals);

  return {
    raw,
    BI,
    BN,
    onChange,
    reset,
  };
}
