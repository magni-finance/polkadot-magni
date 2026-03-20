import { ErrorFragment, ethers, isAddress, parseEther } from 'ethers';

import { green } from 'ansi-colors';
import { merge } from 'lodash';

import { __scope } from './__scope';

interface Args {
  from: string;
  to: string;
  value: string;
}

`
pnpm hardhat misc send-eth --from cold-wallet --to order-trigger-1  --value 1 --network mitosis:testnet
pnpm hardhat misc send-eth --from cold-wallet --to order-trigger-2  --value 1 --network mitosis:testnet
pnpm hardhat misc send-eth --from cold-wallet --to order-trigger-3  --value 1 --network mitosis:testnet
pnpm hardhat misc send-eth --from cold-wallet --to oracle-1         --value 1 --network mitosis:testnet
pnpm hardhat misc send-eth --from cold-wallet --to oracle-2         --value 1 --network mitosis:testnet
pnpm hardhat misc send-eth --from cold-wallet --to oracle-3         --value 1 --network mitosis:testnet
pnpm hardhat misc send-eth --from cold-wallet --to oracle-4         --value 1 --network mitosis:testnet
pnpm hardhat misc send-eth --from cold-wallet --to oracle-5         --value 1 --network mitosis:testnet
pnpm hardhat misc send-eth --from cold-wallet --to oracle-6         --value 1 --network mitosis:testnet
pnpm hardhat misc send-eth --from cold-wallet --to oracle-7         --value 1 --network mitosis:testnet
pnpm hardhat misc send-eth --from cold-wallet --to oracle-8         --value 1 --network mitosis:testnet
pnpm hardhat misc send-eth --from cold-wallet --to dToken-manager         --value 1 --network mitosis:testnet
pnpm hardhat misc send-eth --from cold-wallet --to dToken-admin           --value 1 --network mitosis:testnet

# trading test account
pnpm hardhat misc send-eth --from cold-wallet --to 0x07ce3e0115A9f8D73826E5D4dAEf1Fe3f7bD64eF           --value 1 --network mitosis:testnet
`;

__scope
  .task('send-eth', 'Send native token')
  .addParam('from', 'From address')
  .addParam('to', 'To address')
  .addParam('value', 'ETH amount')
  .setAction(async ({ from, to, value }: Args, hre) => {
    const { getEOAAddress, waitAndLogAccumulatedGasUsed } = await import('@lib');

    const fromSigner = await hre.ethers.getSigner(isAddress(from) ? from : getEOAAddress(from));
    const toAddress = isAddress(to) ? to : getEOAAddress(to);

    const tx = await fromSigner.sendTransaction({
      to: toAddress,
      value: parseEther(value),
    });

    await waitAndLogAccumulatedGasUsed(tx, `send ${value} ETH from ${from} to ${to}`);
  });
