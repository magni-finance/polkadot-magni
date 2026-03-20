import { BigNumberish, formatUnits, parseUnits } from 'ethers';

export function parseExp(v: string): bigint {
  if (v === '0') return BigInt(0);

  // base: float string, exp: int string
  const [base, exp] = v.split('e');

  if (exp === undefined) throw new Error(`Invalid number format: ${v}`);

  return parseUnits(base, parseInt(exp, 10));
}

const _generate = (decimals: number) => ({
  format: (v: BigNumberish) => formatUnits(v, decimals),
  parse: (v: string) => parseUnits(v, decimals),
});

export const { format: foramtBTC, parse: parseBTC } = _generate(8);
export const { format: foramtUSDC, parse: parseUSDC } = _generate(6);
export const { format: foramtGWei, parse: parseGWei } = _generate(9);
