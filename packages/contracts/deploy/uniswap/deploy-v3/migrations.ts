import { BigNumberish, Signer } from 'ethers';

import { HardhatEthersSigner } from '@nomicfoundation/hardhat-ethers/signers';

import { GenericMigrationStep } from './migrate';

export interface MigrationState {
  readonly v3CoreFactory?: string;
  readonly swapRouter02?: string;
  readonly nftDescriptorLibrary?: string;
  readonly nonfungibleTokenPositionDescriptor?: string;
  readonly descriptorProxy?: string;
  readonly multicall2?: string;
  readonly proxyAdmin?: string;
  readonly quoterV2?: string;
  readonly tickLens?: string;
  readonly v3Migrator?: string;
  readonly v3Staker?: string;
  readonly nonfungibleTokenPositionManager?: string;
}

export type StepOutput = { message: string; hash?: string; address?: string };

export type MigrationConfig = {
  signer: Signer | HardhatEthersSigner;
  gasPrice: BigNumberish | undefined;
  weth9Address: string;
  nativeCurrencyLabelBytes: string;
  v2CoreFactoryAddress: string;
  ownerAddress: string;
};

export type MigrationStep = GenericMigrationStep<MigrationState, MigrationConfig, StepOutput[]>;
