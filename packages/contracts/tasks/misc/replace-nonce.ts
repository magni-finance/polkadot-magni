import { types } from 'hardhat/config';

import { isAddress } from 'ethers';

import { green } from 'ansi-colors';
import Bluebird from 'bluebird';

import { __scope } from './__scope';

interface Args {
  signer: string;
  nextNonce: number;
  justPrint: boolean;
  batchSize: number;
}

`
npx hardhat misc replace-nonce --signer "price-oracles[0]" --just-print --network localhost
npx hardhat misc replace-nonce --signer "price-oracles[1]" --just-print --network localhost
npx hardhat misc replace-nonce --signer "price-oracles[2]" --just-print --network localhost
npx hardhat misc replace-nonce --signer "price-oracles[3]" --just-print --network localhost
npx hardhat misc replace-nonce --signer "price-oracles[4]" --just-print --network localhost
npx hardhat misc replace-nonce --signer "price-oracles[5]" --just-print --network localhost
npx hardhat misc replace-nonce --signer "price-oracles[6]" --just-print --network localhost
npx hardhat misc replace-nonce --signer "price-oracles[7]" --just-print --network localhost
`;

__scope
  .task('replace-nonce', 'Replace account nonce by sending tx with same nonce')
  .addParam('signer', 'The account name or address to replace nonce')
  .addOptionalParam('batchSize', 'The batch size', 4, types.int)
  .addOptionalParam<number>('nextNonce', 'The next nonce to replace', undefined, types.int)
  .addFlag('justPrint', 'Just print the nonce diff')
  .setAction(async (args: Args, hre) => {
    const { getNamedSigner } = await import('@lib');

    const signer = isAddress(args.signer) ? await hre.ethers.getSigner(args.signer) : await getNamedSigner(args.signer);
    const signerAddress = await signer.getAddress();

    console.log(`Using signer: ${signerAddress} (${green(args.signer)})`);

    const currentNonce = await hre.ethers.provider.getTransactionCount(signerAddress, 'latest');
    const pendingNonce = await hre.ethers.provider.getTransactionCount(signerAddress, 'pending');
    const targetNonce = args.nextNonce ?? pendingNonce;
    const diff = targetNonce - currentNonce;

    console.log(`
      Current nonce     : ${currentNonce}
      Pending nonce     : ${pendingNonce}
      Custom next nonce : ${args.nextNonce}
      Nonce diff        : ${diff}
`);

    if (args.justPrint) return;

    let nonce = currentNonce;
    while (nonce < targetNonce) {
      const nextNonce = Math.min(nonce + args.batchSize, targetNonce);
      const nonces = Array.from({ length: nextNonce - nonce }, (_, i) => nonce + i);

      await Promise.all(
        nonces.map(async (nonce) => {
          const remaining = targetNonce - nonce;
          console.log(`Sending tx. signer: ${args.signer} nonce: ${nonce} remaining: ${remaining}`);
          try {
            const tx = await signer.sendTransaction({
              to: signerAddress,
              value: 0,
              nonce,
            });
            await tx.wait(1);
          } catch (error: any) {
            console.error(error.message);
          }
        }),
      );

      nonce += nonces.length;

      await Bluebird.delay(400 * args.batchSize);
    }
  });
