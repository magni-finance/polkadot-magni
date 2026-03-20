export * from './tick-utils';
export * from './bigint-utils';
export * from './network-utils';
export * from './format-utils';
export * from './rebase-utils';

export async function sleep(ms: number = 1000) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * @notice sleep while some of `_conditions` return true
 * @param ms
 */
export async function sleepWhile(_conditions: () => Promise<boolean> | Array<() => Promise<boolean>>, ms?: number) {
  const conditions = Array.isArray(_conditions) ? _conditions : [_conditions];

  while (true) {
    const values = await Promise.all(conditions.map((checker) => checker()));

    if (values.some((v) => v === true)) {
      await sleep(ms);
    } else {
      break;
    }
  }
}
