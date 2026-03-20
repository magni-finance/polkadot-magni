import { ErrorFragment, ethers, formatEther, isAddress, parseEther } from 'ethers';

import { green } from 'ansi-colors';
import { merge } from 'lodash';

import { __scope } from './__scope';

interface Args {
  from: string;
  to: string[];
  threshold: string;
  value: string;
}

`

pnpm hardhat misc fund-eth --from cold-wallet --threshold 0.5 --value 2 \
  order-trigger-1 order-trigger-2 order-trigger-3 oracle-1 oracle-2 oracle-3 oracle-4 oracle-5 oracle-6 oracle-7 oracle-8 \
  --network mitosis:testnet
`;

__scope
  .task('fund-eth', 'Fund native token to addresses with balance less than threshold')
  .addParam('from', 'From address')
  .addVariadicPositionalParam('to', 'To address')
  .addParam('threshold', 'ETH threshold')
  .addParam('value', 'ETH value')
  .setAction(async ({ from, to, ...args }: Args, hre) => {
    const { getEOAAddress, waitAndLogAccumulatedGasUsed } = await import('@lib');

    const threshold = parseEther(args.threshold);
    const value = parseEther(args.value);

    const fromSigner = await hre.ethers.getSigner(isAddress(from) ? from : getEOAAddress(from));
    console.log(`signer balance: ${formatEther(await hre.ethers.provider.getBalance(fromSigner))}`);

    const toAddress = to.map((t) => (isAddress(t) ? t : getEOAAddress(t)));

    let nonce = await hre.ethers.provider.getTransactionCount(fromSigner);

    for (const to of toAddress) {
      const balance = await fromSigner.provider.getBalance(to);
      console.log(`balance of ${to}: ${formatEther(balance)}`);

      if (balance < threshold) {
        const tx = await fromSigner.sendTransaction({ to, value: value - balance, nonce: nonce++ });
        await waitAndLogAccumulatedGasUsed(tx, `fund ${formatEther(value - balance)} ETH to ${to}`);
      }
    }
  });
