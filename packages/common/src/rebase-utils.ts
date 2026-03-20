import { BigNumberish, getBigInt } from 'ethers';

import BigNumber from 'bignumber.js';

export class Rebase {
  public elastic: bigint;
  public base: bigint;

  constructor(elastic: BigNumberish, base: BigNumberish) {
    this.elastic = getBigInt(elastic);
    this.base = getBigInt(base);
  }

  public toBase(elastic: bigint, roundUp: boolean): bigint {
    if (this.elastic === 0n) {
      return elastic;
    } else {
      let base = (elastic * this.base) / this.elastic;
      if (roundUp && (base * this.elastic) / this.base < elastic) {
        base += 1n;
      }
      return base;
    }
  }

  public toElastic(base: bigint, roundUp: boolean): bigint {
    if (this.base === 0n) {
      return base;
    } else {
      let elastic = (base * this.elastic) / this.base;
      if (roundUp && (elastic * this.base) / this.elastic < base) {
        elastic += 1n;
      }
      return elastic;
    }
  }

  public add(elastic: bigint, roundUp: boolean): { rebase: Rebase; base: bigint } {
    const base = this.toBase(elastic, roundUp);

    this.elastic += elastic;
    this.base += base;

    return { rebase: this, base };
  }

  public sub(elastic: bigint, base: bigint): Rebase {
    this.elastic -= elastic;
    this.base -= base;
    return this;
  }

  public addElastic(elastic: bigint): bigint {
    return (this.elastic += elastic);
  }

  public subElastic(elastic: bigint): bigint {
    return (this.elastic -= elastic);
  }
}

export class RebaseBigNumber {
  public elastic: BigNumber;
  public base: BigNumber;

  constructor(elastic: BigNumber, base: BigNumber) {
    this.elastic = elastic;
    this.base = base;
  }

  public toBase(elastic: BigNumber, roundUp: boolean): BigNumber {
    if (this.elastic.isZero()) {
      return elastic;
    } else {
      let base = elastic.multipliedBy(this.base).dividedBy(this.elastic);
      if (roundUp && base.multipliedBy(this.elastic).dividedBy(this.base).isLessThan(elastic)) {
        base = base.plus(1);
      }
      return base;
    }
  }

  public toElastic(base: BigNumber, roundUp: boolean): BigNumber {
    if (this.base.isZero()) {
      return base;
    } else {
      let elastic = base.multipliedBy(this.elastic).dividedBy(this.base);
      if (roundUp && elastic.multipliedBy(this.base).dividedBy(this.elastic).isLessThan(base)) {
        elastic = elastic.plus(1);
      }
      return elastic;
    }
  }

  public add(elastic: BigNumber, roundUp: boolean): { rebase: RebaseBigNumber; base: BigNumber } {
    const base = this.toBase(elastic, roundUp);

    this.elastic = this.elastic.plus(elastic);
    this.base = this.base.plus(base);

    return { rebase: this, base };
  }

  public sub(elastic: BigNumber, base: BigNumber): RebaseBigNumber {
    this.elastic = this.elastic.minus(elastic);
    this.base = this.base.minus(base);
    return this;
  }

  public addElastic(elastic: BigNumber): BigNumber {
    return (this.elastic = this.elastic.plus(elastic));
  }

  public subElastic(elastic: BigNumber): BigNumber {
    return (this.elastic = this.elastic.minus(elastic));
  }
}
