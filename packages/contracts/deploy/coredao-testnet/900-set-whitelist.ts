import hre from 'hardhat';

import { getBigInt } from 'ethers';

import { getConfig } from '@data';
import { CallWhitelist__setWhitelistedArray } from '@deploy/common/call-policy/CallWhitelist';
import { CallPolicyUtils } from '@lib';
import { AllowedType } from '@lib/call-policy/types';

// eslint-disable-next-line @typescript-eslint/naming-convention
export async function main() {
  const config = getConfig(hre);

  for (const v of config.callWhitelist.values) {
    const address = await CallPolicyUtils.getContractAddress(v.contract);

    const selectorAndAllowedTypes = await Promise.all(
      v.methods.map(async (m) => {
        const selector = await CallPolicyUtils.getFunctionSelector(v.contract, m);
        const allowedType =
          m.allowedType === AllowedType.None
            ? '0'
            : m.allowedType === AllowedType.CheckSolvency
              ? '1'
              : m.allowedType === AllowedType.NoCheck
                ? '2'
                : undefined;

        if (allowedType === undefined) throw new Error(`Invalid allowedType: ${m.allowedType}`);

        return {
          selector,
          allowedType,
        };
      }),
    );

    const selectorByAllowedType: Record<string, string[]> = selectorAndAllowedTypes.reduce(
      (acc, { selector, allowedType }) => {
        if (acc[allowedType] === undefined) acc[allowedType] = [];
        acc[allowedType].push(selector);
        return acc;
      },
      {} as Record<string, string[]>,
    );

    // 1. whitelists
    for (const [allowedType, selectors] of Object.entries(selectorByAllowedType)) {
      await CallWhitelist__setWhitelistedArray(address, selectors, getBigInt(allowedType));
    }
  }
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
