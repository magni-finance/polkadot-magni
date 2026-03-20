import { ZeroAddress, getAddress, getBigInt, isAddress } from 'ethers';

import { green, red } from 'ansi-colors';

import { __scope } from './__scope';

interface Args {
  signer: string;
}

__scope
  .task('create-account', 'Get Account contract address from AccountFactory')
  .addParam('signer', 'Signer name or address')
  .setAction(async (args: Args, hre) => {
    const { getContractAddress, getNamedSigner, waitAndLogAccumulatedGasUsed } = await import('@lib');

    const AccountFactory = await hre.ethers.getContractAt('AccountFactory', getContractAddress('AccountFactory'));

    const signer = isAddress(args.signer) ? await hre.ethers.getSigner(args.signer) : await getNamedSigner(args.signer);

    let accountAddress = await AccountFactory.accounts(signer);
    if (accountAddress !== ZeroAddress) {
      console.log(green(`Owner   address: ${signer.address} Account address: ${accountAddress}`));
      return;
    }

    const tx = await AccountFactory.connect(signer)['createAccount()']();
    await waitAndLogAccumulatedGasUsed(tx, 'createAccount');

    accountAddress = await AccountFactory.accounts(signer);
    console.log(green(`Owner   address: ${signer.address} Account address: ${accountAddress}`));
  });
