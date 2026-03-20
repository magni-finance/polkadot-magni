import { ethers } from 'hardhat';

import { parseEther } from 'ethers';

import bfbtcAddress from '@data/coredao-testnet/bfbtc.json';
import { skipIfNotNetwork, snapshotHook } from '@test/utils';
import { IBfbtc } from '@typechain-types';

describe('BfBTC Contract State', function () {
  snapshotHook();

  let bfbtc: IBfbtc;

  beforeEach(async function () {
    skipIfNotNetwork.call(this, 'coredao-testnet');

    bfbtc = await ethers.getContractAt('IBfbtc', bfbtcAddress.BfBtc);
  });

  it('read states', async function () {
    console.log('decimalConversionRate', await bfbtc.decimalConversionRate()); // error: NOT_ACTIVATED
    console.log('oracle', await bfbtc.oracle()); // error: NOT_ACTIVATED
    console.log('decimals', await bfbtc.decimals());
    console.log('symbol', await bfbtc.symbol());
    console.log('token', await bfbtc.token());
    console.log('totalSupply', await bfbtc.totalSupply());

    console.log('sharedDecimals', await bfbtc.sharedDecimals());
    console.log('stalePriceDelay', await bfbtc.stalePriceDelay());

    console.log('underlyingAsset', await bfbtc.underlyingAsset());
    console.log('underlyingDecimals', await bfbtc.underlyingDecimals());
    console.log('underlyingWallet', await bfbtc.underlyingWallet());
    console.log('currentEpoch', await bfbtc.currentEpoch());
    console.log('currentRatio', await bfbtc.currentRatio());
    console.log('minDepositTokenAmount', await bfbtc.minDepositTokenAmount());
    console.log('minWithdrawBfbtcAmount', await bfbtc.minWithdrawBfbtcAmount());
    console.log('cooldownEpoches', await bfbtc.cooldownEpoches());

    const currentEpoch = await bfbtc.currentEpoch();

    console.log('getLatestPrice(true)', await bfbtc.getLatestPrice(true));
    console.log('getLatestPrice(false)', await bfbtc.getLatestPrice(false));
    console.log('ratio', await bfbtc.ratio(currentEpoch));
    console.log('underlyingPrice', await bfbtc.underlyingPrice(currentEpoch));

    console.log('previewDeposit(1e8)', await bfbtc.previewDeposit(1e8));
  });
});
