import { formatEther } from 'ethers';

import Bluebird from 'bluebird';

import { __scope } from './__scope';

__scope.task('log-accounts', 'Log the accounts').setAction(async (_, hre) => {
  {
    hre.ethers
      .getSigner('0x7aa1432A73B3Db3dA4A85C1D3Ef9292c4A6a6a05')
      .then(() => {
        console.log('test signer can be fetched');
      })
      .catch((e) => {
        console.log("test signer can't be fetched");
        console.log(e);
      });
  }

  const { getEOANames, getEOAAddress } = await import('@lib');
  const eoaNames = getEOANames();
  console.log('eoaNames', eoaNames);

  const nameByAddress = Object.fromEntries(
    eoaNames.filter((name) => name !== 'users' && name !== 'lps').map((name) => [getEOAAddress(name).toLowerCase(), name]),
  );

  console.log('nameByAddress', nameByAddress);

  const accounts = await hre.ethers.getSigners();

  const datas = await Bluebird.map(
    accounts,
    async (account) => ({
      account,
      name: nameByAddress[account.address.toLowerCase()] || '',
      balance: await hre.ethers.provider.getBalance(account),
      nonce: await hre.ethers.provider.getTransactionCount(account),
    }),
    { concurrency: 4 },
  );

  datas.forEach((data, i) => {
    console.log(
      `Account ${i.toString().padEnd(2)}: ${data.account.address} (Nonce: ${data.nonce}, Balance: ${formatEther(data.balance)} ETH) ${data.name && `- ${data.name}`}`,
    );
  });
});
