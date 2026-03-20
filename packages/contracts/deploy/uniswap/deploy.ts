import hre from 'hardhat';

import { TransactionReceipt, ZeroAddress, getAddress } from 'ethers';

import { NETWOKR_DIR, getNamedSigner, waitAndLogAccumulatedGasUsed } from '@lib';
import * as fs from 'fs';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import __v3Deploy__deploy from './deploy-v3/deploy';
import { MigrationState } from './deploy-v3/migrations';
import { asciiStringToBytes32 } from './deploy-v3/util/asciiStringToBytes32';

const STATE_FILE = path.join(NETWOKR_DIR, 'uniswap-deployment.json');

export function getUniswapAddress(key: keyof MigrationState) {
  const STATE_RAW = existsSync(STATE_FILE) ? fs.readFileSync(STATE_FILE, 'utf-8') : '';
  const STATE: MigrationState = STATE_RAW ? JSON.parse(STATE_RAW) : {};
  const address = STATE[key];
  if (address === undefined) {
    throw new Error(`No address found for ${key}`);
  }
  return getAddress(address);
}

export async function deployUniswap(weth9Address: string) {
  const deployer = await getNamedSigner('deployer');

  const STATE_FILE = path.join(NETWOKR_DIR, 'uniswap-deployment.json');
  const STATE_RAW = existsSync(STATE_FILE) ? await readFile(STATE_FILE, 'utf-8') : '';
  const STATE: MigrationState = STATE_RAW ? JSON.parse(STATE_RAW) : {};

  const allContractDeployed =
    (await Promise.all(Object.values(STATE).map(async (addr) => addr && addr !== ZeroAddress && (await hre.ethers.provider.getCode(addr)) !== '0x'))).every(
      (v) => v === true,
    ) && Object.keys(STATE).length === 12;

  if (allContractDeployed) {
    console.log('Uniswap already deployed, skipping');
    return;
  }

  const generator = __v3Deploy__deploy({
    signer: deployer,
    weth9Address,
    gasPrice: undefined,
    nativeCurrencyLabelBytes: asciiStringToBytes32('ETH'),
    v2CoreFactoryAddress: ZeroAddress,
    ownerAddress: await deployer.getAddress(),
    initialState: STATE,
    onStateChange: async (newState) => {
      const newStateMap = { ...STATE, ...newState };
      await writeFile(STATE_FILE, JSON.stringify(newStateMap, null, 2));

      // override hre.tracer nameTags
      Object.entries(newState).forEach(([key, address]) => {
        if (address && address !== ZeroAddress) {
          hre.tracer.nameTags[address] = `UniswapV3:${key}`;
        }
      });
    },
  });

  let step = 1;
  const results = [];
  for await (const result of generator) {
    console.log(`Step ${step++} complete`, result);
    results.push(result);

    // wait 15 minutes for any transactions sent in the step
    await Promise.all(
      result.map(async (stepResult): Promise<TransactionReceipt | true | null> => {
        if (stepResult.hash) {
          const tx = await deployer.provider.getTransaction(stepResult.hash);
          if (tx) {
            return await waitAndLogAccumulatedGasUsed(tx);
          }
          return null;
        } else {
          return Promise.resolve(true);
        }
      }),
    );
  }
}
