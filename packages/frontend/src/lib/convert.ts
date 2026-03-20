/**
 * Solidity type <> TypeScript type mapping
 *  - From side: Solidity (typechain, wgami)
 *  - To side: TypeScript (BigNumber, struct wrapper)
 */
import { RebaseBigNumber } from '@IHB1-Foundation/magni-common';
import BigNumber from 'bignumber.js';

export function fromBigInt(value: bigint, decimals: number): BigNumber {
  return new BigNumber(value.toString()).dividedBy(new BigNumber(10).pow(decimals));
}

export function fromBitIntIfNotUndefined(value: bigint | undefined, decimals: number): BigNumber | undefined {
  return value === undefined ? undefined : fromBigInt(value, decimals);
}

export function toBigInt(value: BigNumber, decimals: number): bigint {
  // For large decimal values (e.g., 28), we need to handle the conversion carefully
  // to avoid JavaScript number precision issues

  // Convert the value to a string with enough decimal places
  const valueStr = value.toFixed(decimals);

  // Split into integer and decimal parts
  const [integerPart = '0', decimalPart = ''] = valueStr.split('.');

  // Pad or trim the decimal part to match the required decimals
  let scaledDecimalPart = decimalPart;

  if (scaledDecimalPart.length > decimals) {
    // Trim excess decimals
    scaledDecimalPart = scaledDecimalPart.slice(0, decimals);
  } else if (scaledDecimalPart.length < decimals) {
    // Pad with zeros
    scaledDecimalPart = scaledDecimalPart.padEnd(decimals, '0');
  }

  // Combine integer and scaled decimal parts
  const resultStr = integerPart + scaledDecimalPart;

  // Remove leading zeros but keep at least one zero
  const cleanedStr = resultStr.replace(/^0+/, '') || '0';

  return BigInt(cleanedStr);
}

export function fromRebase(
  v: readonly [bigint, bigint] | { elastic: bigint; base: bigint },
  decimals: number,
): RebaseBigNumber {
  const elastic = Array.isArray(v) ? v[0] : 'elastic' in v ? v.elastic : undefined;
  const base = Array.isArray(v) ? v[1] : 'base' in v ? v.base : undefined;

  if (elastic === undefined) throw new Error(`elastic is undefined`);
  if (base === undefined) throw new Error(`base is undefined`);

  return new RebaseBigNumber(fromBigInt(elastic, decimals), fromBigInt(base, decimals));
}

export function toRebase(v: RebaseBigNumber, decimals: number): [bigint, bigint] {
  return [toBigInt(v.elastic, decimals), toBigInt(v.base, decimals)];
}

// Default token display configuration for unknown tokens
const DEFAULT_TOKEN_CONFIG = {
  displayPrecision: 6,
  minPrecision: 6,
  maxPrecision: 10,
};

// Helper function to get token display configuration from tokenList or use defaults
export function getTokenDisplayConfig(
  tokenSymbol: string | undefined,
  tokenList?: Array<any>,
): { displayPrecision: number; minPrecision?: number; maxPrecision?: number } {
  if (!tokenSymbol) return DEFAULT_TOKEN_CONFIG;

  // Try to find token in tokenList
  const token = tokenList?.find((t) => t.symbol === tokenSymbol);
  if (token && token.displayPrecision !== undefined) {
    return {
      displayPrecision: token.displayPrecision,
      minPrecision: token.minPrecision,
      maxPrecision: token.maxPrecision,
    };
  }

  // Return default config
  return DEFAULT_TOKEN_CONFIG;
}

// Helper function to determine appropriate precision based on value size
export function getDynamicPrecision(value: BigNumber, tokenSymbol?: string, tokenList?: Array<any>): number {
  const config = getTokenDisplayConfig(tokenSymbol, tokenList);

  if (value.isZero()) return config.displayPrecision;

  // For very small values (< 0.000001), show maximum precision
  if (value.isLessThan(0.000001)) {
    return config.maxPrecision || 10;
  }

  // For small values (< 0.001), show more decimals
  if (value.isLessThan(0.001)) {
    return Math.max(config.displayPrecision, 8);
  }

  // For values < 1, show standard precision + 2
  if (value.isLessThan(1)) {
    return Math.min(config.displayPrecision + 2, config.maxPrecision || 10);
  }

  // For normal values, use configured precision
  return config.displayPrecision;
}

// Enhanced formatting function with dynamic precision for token amounts
export function formatTokenAmount(
  value: BigNumber | string,
  tokenSymbol?: string,
  options?: {
    useCommas?: boolean;
    forcePrecision?: number;
    showFullPrecision?: boolean;
    tokenList?: Array<any>;
  },
): string {
  const { useCommas = true, forcePrecision, showFullPrecision = false, tokenList } = options || {};

  // Convert string to BigNumber if needed
  const bigNumberValue = typeof value === 'string' ? BigNumber(value) : value;

  if (bigNumberValue.isZero()) {
    return '0';
  }

  // Get precision
  let precision: number;
  if (forcePrecision !== undefined) {
    precision = forcePrecision;
  } else if (showFullPrecision) {
    const config = getTokenDisplayConfig(tokenSymbol, tokenList);
    precision = config.maxPrecision || 10;
  } else {
    precision = getDynamicPrecision(bigNumberValue, tokenSymbol, tokenList);
  }

  // Format the value
  let formatted = useCommas ? bigNumberValue.toFormat(precision) : bigNumberValue.toFixed(precision);

  // If the value is very small and rounds to 0, show in scientific notation
  if ((!bigNumberValue.isZero() && formatted === '0') || formatted.match(/^0\.0+$/)) {
    formatted = bigNumberValue.toExponential(2);
  }

  return formatted;
}

// Utility function to format number with commas (for input fields)
export function formatWithCommas(value: string): string {
  // Remove all commas first
  const cleanValue = value.replace(/,/g, '');

  // Split into integer and decimal parts
  const parts = cleanValue.split('.');

  // Add commas to integer part
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  // Join back together
  return parts.join('.');
}

// Utility function to remove commas from formatted number
export function removeCommas(value: string): string {
  return value.replace(/,/g, '');
}
