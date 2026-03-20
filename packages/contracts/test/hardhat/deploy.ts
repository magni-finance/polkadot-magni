import hre, { ethers } from 'hardhat';

import { parseEther } from 'ethers';

import { NetworkData } from '@IHB1-Foundation/magni-common';
import { default as EOA__hardhat } from '@data/hardhat/EOA.json';
import { main as _000 } from '@deploy/hardhat/000-basic-mocks';
import { main as _001 } from '@deploy/hardhat/001-coredao-mocks';
import { main as _002 } from '@deploy/hardhat/002-liar-finance-mocks';
import { main as _003 } from '@deploy/hardhat/003-swapscanner-mocks';
import { main as _004 } from '@deploy/hardhat/004-bitfi-mocks';
import { main as _100 } from '@deploy/hardhat/100-magni-initial';
import { main as _200 } from '@deploy/hardhat/200-basic-oracles';
import { main as _201 } from '@deploy/hardhat/201-core-oracles';
import { main as _202 } from '@deploy/hardhat/202-liar-finance-oracles';
import { main as _203 } from '@deploy/hardhat/203-swapscanner-oracles';
import { main as _204 } from '@deploy/hardhat/204-bitfi-oracles';
import { main as _300 } from '@deploy/hardhat/300-basic-cauldrons';
import { main as _301 } from '@deploy/hardhat/301-coredao-cauldrons';
import { main as _302 } from '@deploy/hardhat/302-liar-finance-cauldrons';
import { main as _303 } from '@deploy/hardhat/303-swapscanner-cauldrons';
import { main as _304 } from '@deploy/hardhat/304-bitfi-cauldrons';
import { main as _800 } from '@deploy/hardhat/800-basic-faucet';
import { main as _801 } from '@deploy/hardhat/801-coredao-faucet';
import { main as _802 } from '@deploy/hardhat/802-liar-finance-faucet';
import { main as _803 } from '@deploy/hardhat/803-swapscanner-faucet';
import { main as _900 } from '@deploy/hardhat/900-set-whitelist';
import { main as _999 } from '@deploy/hardhat/999-uniswap-v3';
import { loadContracts__hardhat } from '@lib/load-contracts';
import { loadFixture, setBalance } from '@nomicfoundation/hardhat-network-helpers';

// eslint-disable-next-line @typescript-eslint/naming-convention
async function _deploy__hardhat() {
  await _000();
  await _001();
  await _002();
  await _003();
  await _004();
  await _100();
  await _200();
  await _201();
  await _202();
  await _203();
  await _204();
  await _300();
  await _301();
  await _302();
  await _303();
  await _304();
  await _800();
  await _801();
  await _802();
  await _803();
  await _900();
  await _999();
}

/// @dev do not use loadFixture(deploy__hardhat) because it's already used in the function
// eslint-disable-next-line @typescript-eslint/naming-convention
export async function deploy__hardhat(opts?: { disableLog?: boolean; disableTracer?: boolean }) {
  const chainId = await ethers.provider.getNetwork().then((n) => Number(n.chainId));

  if (chainId !== NetworkData.hardhat.chainId) {
    return false;
  }

  const oldLog = console.log;
  const oldTracerEnabled = hre.tracer.enabled;

  if (opts?.disableLog) {
    console.log = () => {};
  }

  if (opts?.disableTracer) {
    hre.tracer.enabled = false;
  }

  await loadFixture(_deploy__hardhat);

  if (opts?.disableLog) {
    console.log = oldLog;
  }

  if (opts?.disableTracer) {
    hre.tracer.enabled = oldTracerEnabled;
  }

  return true;
}

export async function loadTestContext__hardhat() {
  // contracts
  const contracts = await loadContracts__hardhat();

  // override tracer address
  for (const [name, contract] of Object.entries(contracts)) {
    if (Array.isArray(contract)) {
      for (const [i, c] of contract.entries()) {
        hre.tracer.nameTags[await c.getAddress()] = `${name}[${i}]`;
      }
    } else {
      hre.tracer.nameTags[await contract.getAddress()] = name;
    }
  }

  // accounts
  const getSigner = async (address: string) => {
    const signer = await ethers.getSigner(address);

    if ((await ethers.provider.getBalance(signer)) === 0n) {
      await setBalance(address, parseEther('1000'));
    }

    return signer;
  };
  // known EOAs
  const [
    deployer,
    mockDeployer,
    gov,
    liquidator,
    // users / lps
    user0,
    user1,
    user2,
    user3,
    user4,
    lp0,
    lp1,
    lp2,
    lp3,
    lp4,
  ] = await Promise.all(
    [
      EOA__hardhat.deployer,
      EOA__hardhat.mockDeployer,
      EOA__hardhat.gov,
      EOA__hardhat.liquidator,
      // users / lps
      ...EOA__hardhat.users,
      ...EOA__hardhat.lps,
    ].map(getSigner),
  );

  const users = [user0, user1, user2, user3, user4];
  const lps = [lp0, lp1, lp2, lp3, lp4];

  const accounts = {
    deployer,
    mockDeployer,
    gov,
    liquidator,
    users,
    lps,
  };

  // override tracer address
  for (const [name, account] of Object.entries(accounts)) {
    if (Array.isArray(account)) {
      for (const [i, c] of account.entries()) {
        hre.tracer.nameTags[await c.getAddress()] = `${name}[${i}]`;
      }
    } else {
      hre.tracer.nameTags[await account.getAddress()] = name;
    }
  }

  return { contracts, accounts };
}

export type TestContextType = Awaited<ReturnType<typeof loadTestContext__hardhat>>;

export async function getSigners__hardhat() {
  const [deployer, gov] = await Promise.all(
    [EOA__hardhat.deployer, EOA__hardhat.gov].map(async (address) => {
      const signer = await ethers.getSigner(address);

      if ((await ethers.provider.getBalance(signer)) === 0n) {
        await setBalance(address, parseEther('1000')).catch((error) => {
          console.error(`Failed to set balance for ${address}: ${error}`);
          throw error;
        });
      }

      return signer;
    }),
  );

  return {
    deployer,
    gov,
  };
}
