import hre, { ethers } from 'hardhat';

import { ContractTransactionResponse, TransactionReceipt, TransactionResponse, formatEther, formatUnits } from 'ethers';

import { blue, gray, magenta } from 'ansi-colors';
import Bluebird from 'bluebird';
import Table from 'cli-table';
import { head } from 'lodash';

import { BLOCK_CONFIRMATION, setContractAddress } from './address-book';

const gasUsedTable = new Table({
  head: ['Caption', 'Gas Used', 'Tx Fee (ETH)', 'Gas Price (Gwei)'],
  colWidths: [60, 14, 14, 24],
});

const tableData: {
  caption: string;
  gasUsed: bigint;
  txFee: bigint;
  gasPrice: bigint;
}[] = [];
let accGasUsed = 0n;
let accTxFee = 0n;

process.on('exit', () => {
  if (tableData.length === 0) return;

  tableData.sort((a, b) => Number(b.gasUsed) - Number(a.gasUsed));
  tableData.forEach((data) => {
    gasUsedTable.push([data.caption.trim().replace(/^\(|\)$/, ''), data.gasUsed.toString(), formatEther(data.txFee), formatUnits(data.gasPrice, 9)]);
  });

  const accGasUsed = tableData.reduce((acc, data) => acc + data.gasUsed, 0n);
  const accTxFee = tableData.reduce((acc, data) => acc + data.txFee, 0n);
  const accGasPrice = tableData.reduce((acc, data) => acc + data.gasPrice, 0n) / BigInt(tableData.length);

  gasUsedTable.push(['Total', accGasUsed.toString(), formatEther(accTxFee), formatUnits(accGasPrice, 9)]);

  // console.log(gasUsedTable.toString());
});

const RECEIPT_FETCH_INTERVAL = 1000;
const VERBOSE = process.env.VERBOSE?.match(/^(true|1|yes|y|t)$/i) !== null;

export async function waitAndLogAccumulatedGasUsed(
  tx: ContractTransactionResponse | TransactionResponse,
  optsOrCaption?:
    | {
        contractName?: string; // deployed contract name
        write?: boolean; // if true, write address to `data/{networkName}.json` file
        caption?: string;
        skipLogging?: boolean;
        skipWaitLogging?: boolean;
      }
    | string,
) {
  const opts = typeof optsOrCaption === 'object' ? optsOrCaption : undefined;
  const caption = typeof optsOrCaption === 'string' ? optsOrCaption : opts?.caption;
  const captionString = caption ? ` (${caption})` : '';
  const isTest = process.env.NODE_ENV === 'test';

  const shouldLogging = VERBOSE || (isTest || opts?.skipLogging ? false : true);

  const logIfPossible = (...args: Parameters<typeof console.log>) => {
    if (shouldLogging) {
      console.log(...args);
    }
  };

  logIfPossible(gray("Transaction sent: %s%s"), tx.hash, captionString); // prettier-ignore

  let receipt: TransactionReceipt | ContractTransactionResponse | null = (await tx.wait(BLOCK_CONFIRMATION))!;

  while (!receipt) {
    receipt = await ethers.provider.getTransactionReceipt(tx.hash);
    if (receipt) break;
    !opts?.skipWaitLogging && console.log(gray('waiting tx mining...: %s%s'), tx.hash, captionString);
    await Bluebird.delay(RECEIPT_FETCH_INTERVAL);
  }

  logIfPossible(gray("Transaction confirmed: %s%s"), tx.hash, captionString); // prettier-ignore

  const txFee = receipt.gasUsed * receipt.gasPrice;
  accGasUsed += receipt.gasUsed;
  accTxFee += txFee;

  tableData.push({
    caption: opts?.contractName ? `deploy ${opts.contractName}` : (captionString ?? 'tx'),
    gasUsed: receipt.gasUsed,
    txFee: txFee,
    gasPrice: receipt.gasPrice,
  });

  // save deployed contract address
  if (opts?.contractName) {
    console.log(
      magenta(
        `contract deployed: ${opts.contractName} at ${receipt.contractAddress!} with tx ${receipt.hash} gasUsed: ${receipt.gasUsed} (acc. ${accGasUsed})`,
      ),
    );

    if (opts?.write) {
      const block = (await tx.getBlock())!;
      setContractAddress(opts.contractName, receipt.contractAddress!, block, tx);
      if (opts.contractName.endsWith('__Proxy')) setContractAddress(opts.contractName.replace('__Proxy', ''), receipt.contractAddress!, block, tx);
    }
    return receipt;
  }

  logIfPossible(blue(`gasUsed: ${receipt.gasUsed}${captionString} with tx ${tx.hash} (acc. gasUsed: ${accGasUsed})`));

  return receipt;
}

export async function waitTxWithoutLogging(
  tx: ContractTransactionResponse | TransactionResponse | Promise<ContractTransactionResponse> | Promise<TransactionResponse>,
) {
  return await waitAndLogAccumulatedGasUsed(await tx, { skipLogging: true, skipWaitLogging: true });
}
