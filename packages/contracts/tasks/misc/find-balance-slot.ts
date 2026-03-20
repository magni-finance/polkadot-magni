import { ErrorFragment, ethers, getBigInt } from 'ethers';

import { gray, green, yellow } from 'ansi-colors';

import { __scope } from './__scope';

__scope.task('find-balance-slot', "Find ERC20's balanceOf slots").setAction(async (_, hre) => {
  const { getTokenSymbols, getTokenAddress, getEOANames, getEOAAddress } = await import('@lib');
  const { getERC20BalanceSlot } = await import('@test/utils');

  const accountNames = getEOANames();
  const accounts = accountNames.map((name) => getEOAAddress(name));
  const symbols = getTokenSymbols().filter((s) => !s.includes(':'));
  const indices: { [symbol: string]: number } = {};

  for (const symbol of symbols) {
    console.log(green(`Token: ${symbol}`));

    const tokenAddress = getTokenAddress(symbol);
    const token = await hre.ethers.getContractAt('ERC20', tokenAddress);

    // find account with non-zero balance
    let account: string | undefined;
    for (const a of accounts) {
      const balance = await token.balanceOf(a);
      if (balance > 0n) {
        console.log(`account: ${a}, balance: ${balance}`);

        account = a;
        break;
      }
    }

    if (!account) {
      console.log(yellow(`No account with non-zero balance for token: ${symbol}`));
      continue;
    }

    // find balance slot
    const balance = await token.balanceOf(account);

    let index = 0;
    const MAX_INDEX = 200;
    for (; index < MAX_INDEX; index++) {
      const balanceSlot = getERC20BalanceSlot(account, index);
      const storage = await hre.ethers.provider.getStorage(tokenAddress, balanceSlot);

      if (getBigInt(storage) !== 0n) {
        console.log(gray(`Index: ${index}, Storage: ${storage}`));
      }

      if (getBigInt(storage) === balance) {
        break;
      }
    }

    if (index === MAX_INDEX) {
      console.log(yellow(`Cannot find balance slot for token: ${symbol}`));
      continue;
    }

    console.log(green(`Index: ${index}`));
    indices[symbol] = index;
  }

  console.log(indices);
});
