import hre, { ethers } from 'hardhat';

import { Addressable, BigNumberish, BlockTag, ContractTransactionResponse, Overrides, TransactionResponse, formatUnits, getAddress, getBigInt } from 'ethers';

import { Rebase } from '@IHB1-Foundation/magni-common';
import { getContractAddress, getContractNames, getEOAAddress, getEOANames } from '@lib';
import { takeSnapshot } from '@nomicfoundation/hardhat-network-helpers';
import { Cauldron, ERC20, IAdapter } from '@typechain-types';
import { ViewOverrides } from '@typechain-types/common';

import { ERC20Interface } from '../../typechain/dist/@openzeppelin/contracts/token/ERC20/ERC20';

export async function setERC20Balance(tokenAddress: string, ownerAddress: string, tokenAmount: BigNumberish, index: BigNumberish = 0) {
  const abiCoder = new ethers.AbiCoder();
  const balanceStorageSlot = getERC20BalanceSlot(ownerAddress, index);
  const newBalance = getBigInt(tokenAmount);

  await ethers.provider.send('hardhat_setStorageAt', [tokenAddress, balanceStorageSlot, abiCoder.encode(['uint256'], [newBalance])]);
}

export function getERC20BalanceSlot(ownerAddress: string, index: BigNumberish = 0) {
  const abiCoder = new ethers.AbiCoder();
  const balanceStorageSlot = ethers.keccak256(abiCoder.encode(['address', 'uint256'], [ownerAddress, index]));
  return balanceStorageSlot;
}

export async function withSnapshot<T>(f: () => Promise<T>): Promise<T> {
  const snapshotId = await ethers.provider.send('evm_snapshot', []);
  try {
    return await f();
  } finally {
    await ethers.provider.send('evm_revert', [snapshotId]);
  }
}

export async function getShareBalanceChange(tx: ContractTransactionResponse, adapter: IAdapter, account: string | Addressable) {
  hre.tracer.enabled && hre.tracer.ignoreNext;
  const before = await adapter.sharesOf(account, { blockTag: tx.blockNumber! - 1 });
  hre.tracer.enabled && hre.tracer.ignoreNext;
  const after = await adapter.sharesOf(account, { blockTag: tx.blockNumber! });
  return after - before;
}

export class TokenNetChange {
  private _map: { [tokenAddress: string]: { [account: string]: bigint } } = {};

  applyTransferEvent(tokenAddress: string, from: string, to: string, amount: bigint) {
    const tokenAddr = getAddress(tokenAddress);
    const fromAddr = getAddress(from);
    const toAddr = getAddress(to);
    if (!this._map[tokenAddr]) {
      this._map[tokenAddr] = {};
    }
    if (fromAddr !== ethers.ZeroAddress) {
      if (!this._map[tokenAddr][fromAddr]) {
        this._map[tokenAddr][fromAddr] = 0n;
      }
      this._map[tokenAddr][fromAddr] -= amount;
    }
    if (toAddr !== ethers.ZeroAddress) {
      if (!this._map[tokenAddr][toAddr]) {
        this._map[tokenAddr][toAddr] = 0n;
      }
      this._map[tokenAddr][toAddr] += amount;
    }
  }

  private async getName(address: string): Promise<string> {
    const addr = getAddress(address);
    // 1. from hre.tracer.nameTags
    if (hre.tracer.nameTags[addr]) {
      return hre.tracer.nameTags[addr];
    }
    // 2. ERC20#symbol
    try {
      const token = await ethers.getContractAt('ERC20', addr);
      hre.tracer.enabled && hre.tracer.ignoreNext;
      return await token.symbol();
    } catch {}

    // 3. getContractNames
    const contractNames = getContractNames();
    for (const name of contractNames) {
      try {
        if (getContractAddress(name).toLowerCase() === addr.toLowerCase()) {
          return name;
        }
      } catch {}
    }

    // 4. getEOANames
    const eoaNames = getEOANames();
    for (const name of eoaNames) {
      try {
        if (getEOAAddress(name).toLowerCase() === addr.toLowerCase()) {
          return name;
        }
      } catch {}
    }

    return address;
  }

  async inspect() {
    // log the map in a readable format. Especially, address is converted by hre.tracer.formatter.address
    for (const tokenAddress of Object.keys(this._map)) {
      console.log(`Token: ${await this.getName(tokenAddress)}`);
      for (const account of Object.keys(this._map[tokenAddress])) {
        const balanceChange = this._map[tokenAddress][account];

        console.log(`  Account: ${await this.getName(account)}, Change: ${balanceChange}`);
      }
    }
  }

  get map() {
    return this._map;
  }

  get(tokenAddress: string, account: string) {
    const tokenAddr = getAddress(tokenAddress);
    const acct = getAddress(account);
    if (!this._map[tokenAddr]) {
      return 0n;
    }
    return this._map[tokenAddr][acct] || 0n;
  }
}

export async function getTokenNetChange(tx: ContractTransactionResponse | TransactionResponse): Promise<TokenNetChange> {
  const receipt = await tx.wait();
  if (!receipt) {
    throw new Error('Transaction receipt not found');
  }

  const result = new TokenNetChange();

  // Create an Interface for ERC20 to decode Transfer events
  const erc20Interface = new ethers.Interface(['event Transfer(address indexed from, address indexed to, uint256 value)']);

  // Parse Transfer events from the receipt logs
  const transferEventSignature = ethers.id('Transfer(address,address,uint256)');

  for (const log of receipt.logs) {
    // Check if this is a Transfer event (by topic signature)
    if (log.topics[0] === transferEventSignature && log.topics.length === 3) {
      try {
        // Decode the Transfer event using the ERC20 interface
        const decodedLog = erc20Interface.decodeEventLog('Transfer', log.data, log.topics);

        const from = getAddress(decodedLog.from);
        const to = getAddress(decodedLog.to);
        const amount = getBigInt(decodedLog.value);
        const tokenAddress = getAddress(log.address);

        result.applyTransferEvent(tokenAddress, from, to, amount);
      } catch (error) {
        // Skip non-ERC20 Transfer events or events that fail to decode
        // This could happen if there are other contracts with Transfer events
        // that have different signatures
        continue;
      }
    }
  }

  return result;
}

export async function getTokenBalanceChange(tx: ContractTransactionResponse, token: ERC20 | string, account: string | Addressable) {
  const tokenContract = typeof token === 'string' ? await ethers.getContractAt('ERC20', token) : token;
  const accountAddress = typeof account === 'string' ? account : await account.getAddress();
  hre.tracer.enabled && hre.tracer.ignoreNext;
  const before = await tokenContract.balanceOf(accountAddress, { blockTag: tx.blockNumber! - 1 });
  hre.tracer.enabled && hre.tracer.ignoreNext;
  const after = await tokenContract.balanceOf(accountAddress, { blockTag: tx.blockNumber! });
  return after - before;
}

// Calculate the collateral ratio of a user in a Cauldron (PRECISION: 1e18, %)
export async function getCollateralRatio(cauldron: Cauldron, user: string | Addressable, overrides?: { blockTag?: BlockTag }) {
  // Contract / EOA addresses
  const adapter = await ethers.getContractAt('IAdapter', await cauldron.adapter());
  const collateral: ERC20 = (await ethers.getContractAt('@openzeppelin/contracts/token/ERC20/ERC20.sol:ERC20', await cauldron.collateral())) as any;
  const mToken: ERC20 = (await ethers.getContractAt('@openzeppelin/contracts/token/ERC20/ERC20.sol:ERC20', await cauldron.mToken())) as any;
  const userAddress = typeof user === 'string' ? user : await user.getAddress();
  const registry = await ethers.getContractAt('Registry', await cauldron.registry());
  const accountFactory = await ethers.getContractAt('AccountFactory', await registry.accountFactory());
  const lendingAccountAddress = await accountFactory.accounts(user);

  // Cauldron exchange rate
  const collateralDecimals = await collateral.decimals();
  const mbtcDecimals = await mToken.decimals();
  const exchangeRate = await cauldron.exchangeRate({ blockTag: overrides?.blockTag }); // 1e18

  // Precisions
  const PRECISION_COL = 10n ** BigInt(collateralDecimals);
  const PRECISION_MBTC = 10n ** BigInt(mbtcDecimals);
  const PRECISION_EXCHANGE_RATE = 10n ** (18n + collateralDecimals - mbtcDecimals);
  const PRECISION_COLLATERAL_RATIO = 10n ** 18n;

  // User collaterals (in share, in asset, 1e{collateralDecimals})
  const collateralInShare = await adapter.sharesOf(lendingAccountAddress, { blockTag: overrides?.blockTag });
  const collateralInAsset = await adapter.convertToAssets(await collateral.getAddress(), collateralInShare, { blockTag: overrides?.blockTag });

  if (collateralInShare === 0n || collateralInAsset === 0n) {
    console.log(`User has no collateral`);
    return 0n;
  }

  // User borrow (in part, in amount, 1e{mbtcDecimals})
  const totalBorrow = await cauldron.totalBorrow({ blockTag: overrides?.blockTag });
  const totalBorrowRebase = new Rebase(totalBorrow.elastic, totalBorrow.base);
  const borrowPart = await cauldron.userBorrowPart(userAddress, { blockTag: overrides?.blockTag });
  const borrowAmount = totalBorrowRebase.toElastic(borrowPart, false);

  // Calculation: collat ratio = debt * exchange rate / collateral
  return (borrowAmount * exchangeRate * PRECISION_COL * PRECISION_COLLATERAL_RATIO * 100n) / (collateralInAsset * PRECISION_MBTC * PRECISION_EXCHANGE_RATE);
}

export async function getCollateralRatioChange(tx: ContractTransactionResponse, cauldron: Cauldron, user: string | Addressable) {
  const before = await getCollateralRatio(cauldron, user, { blockTag: tx.blockNumber! - 1 });
  const after = await getCollateralRatio(cauldron, user, { blockTag: tx.blockNumber! });
  return after - before;
}

let _logged: { [network: string]: boolean } = {};
export function skipIfNotNetwork(this: Mocha.Context, networkName: string) {
  if (!process.env.HARDHAT_FORK_NETWORK_NAME && networkName === 'hardhat') return;

  if (process.env.HARDHAT_FORK_NETWORK_NAME !== networkName) {
    if (_logged[networkName] !== true) {
      console.log(`This test requires ${networkName} fork. Set HARDHAT_FORK_NETWORK_NAME to ${networkName}. Found: ${process.env.HARDHAT_FORK_NETWORK_NAME}`);
      _logged[networkName] = true;
    }
    this.skip();
  }
}

export function snapshotHook() {
  let snapshot: Awaited<ReturnType<typeof takeSnapshot>>;

  before(async function () {
    snapshot = await takeSnapshot();
  });
  after(async function () {
    await snapshot.restore();
  });
}
