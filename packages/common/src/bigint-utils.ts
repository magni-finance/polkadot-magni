import { BigNumberish, getBigInt } from 'ethers';

// make BigInt JSON serializable
(BigInt.prototype as any).toJSON = function () {
  return this.toString();
};

export function addBigIntToString(a: BigNumberish, b: BigNumberish): string {
  return (getBigInt(a) + getBigInt(b)).toString();
}

/**
 * @example JSON.stringify({ a: 1n }, replaceBigInt, null)
 */
export function replaceBigInt(key: string, value: any) {
  if (typeof value === 'bigint') {
    return value.toString();
  }
  return value;
}

export function get10Power(n: number | bigint): bigint {
  return 10n ** getBigInt(n);
}

export function maxBigInt(a: bigint, b: bigint) {
  return a > b ? a : b;
}

export function adjustBigInt(v: bigint, numerator: number | bigint, denominator: number | bigint): bigint {
  const n = getBigInt(numerator);
  const d = getBigInt(denominator);
  return (v * n * d) / (d * d);
}

export class BigIntMath {
  public static min(...args: bigint[]): bigint {
    let min = args[0];
    for (let i = 1; i < args.length; i++) {
      if (args[i] < min) {
        min = args[i];
      }
    }
    return min;
  }

  public static max(...args: bigint[]): bigint {
    let max = args[0];
    for (let i = 1; i < args.length; i++) {
      if (args[i] > max) {
        max = args[i];
      }
    }
    return max;
  }

  public static avg(...args: bigint[]): bigint {
    if (args.length === 0) throw new Error(`BigIntMath.avg: args.length === 0`);
    let sum = 0n;
    for (const v of args) {
      sum += v;
    }
    return sum / BigInt(args.length);
  }

  public static median(...args: bigint[]): bigint {
    if (args.length === 0) throw new Error(`BigIntMath.median: args.length === 0`);
    const sortedArgs = args.slice().sort();
    const mid = Math.floor(sortedArgs.length / 2);
    return sortedArgs.length % 2 === 0 ? (sortedArgs[mid - 1] + sortedArgs[mid]) / 2n : sortedArgs[mid];
  }

  public static wmul(x: bigint, y: bigint, precision = 18): bigint {
    const factor = 10n ** BigInt(precision);
    // return (x * y + factor / 2n) / factor;
    return (x * y) / factor;
  }

  public static wdiv(x: bigint, y: bigint, precision = 18): bigint {
    if (y === 0n) throw new Error('BigIntMath.wdiv: division by zero');
    const factor = 10n ** BigInt(precision);
    // return (x * factor + y / 2n) / y;
    return (x * factor) / y;
  }

  public static winv(x: bigint, precision = 18): bigint {
    const factor = 10n ** BigInt(precision);
    return BigIntMath.wdiv(factor, x, precision);
  }
}
