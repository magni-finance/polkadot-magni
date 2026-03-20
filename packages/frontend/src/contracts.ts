import {
  AccountFactory__factory,
  Account__factory,
  Cauldron__factory,
  IAdapter__factory,
  IERC20Metadata__factory,
  IQuoterV2__factory,
  MockERC20__factory,
  SwapRouter02__factory,
} from '@IHB1-Foundation/magni-typechain';
import { uniqBy } from 'lodash';

const allAbis = [
  Cauldron__factory.abi,
  IERC20Metadata__factory.abi,
  Account__factory.abi,
  AccountFactory__factory.abi,
  IAdapter__factory.abi,
  MockERC20__factory.abi,
].flat();
const errorAbis = uniqBy(
  allAbis.filter((a) => a.type === 'error'),
  (a) => a.name,
);

export const ERC20Config = (address: string, chainId?: any) =>
  ({
    address: address as `0x${string}`,
    abi: [...IERC20Metadata__factory.abi, ...errorAbis],
    chainId,
  }) as const;
export const MockERC20Config = (address: string, chainId?: any) =>
  ({
    address: address as `0x${string}`,
    abi: [...MockERC20__factory.abi, ...errorAbis],
    chainId,
  }) as const;
export const MockEarnConfig = (address: string, chainId?: any) =>
  ({
    address: address as `0x${string}`,
    abi: [...MockERC20__factory.abi, ...errorAbis],
    chainId,
  }) as const;
export const STCoreConfig = (address: string, chainId?: any) =>
  ({
    address: address as `0x${string}`,
    abi: [...MockERC20__factory.abi, ...errorAbis],
    chainId,
  }) as const;

export const CauldronConfig = (address: string, chainId?: any) =>
  ({
    address: address as `0x${string}`,
    abi: [...Cauldron__factory.abi, ...errorAbis],
    chainId,
  }) as const;

export const LendingAccountFactoryConfig = (address: string, chainId?: any) =>
  ({
    address: address as `0x${string}`,
    abi: [...AccountFactory__factory.abi, ...errorAbis],
    chainId,
  }) as const;

export const LendingAccountConfig = (address: string, chainId?: any) =>
  ({
    address: address as `0x${string}`,
    abi: [...Account__factory.abi, ...errorAbis],
    chainId,
  }) as const;

export const AdapterConfig = (address: string, chainId?: any) =>
  ({
    address: address as `0x${string}`,
    abi: [...IAdapter__factory.abi, ...errorAbis],
    chainId,
  }) as const;

export const UniswapQuoterV2Config = (address: string, chainId?: any) =>
  ({
    address: address as `0x${string}`,
    abi: [...IQuoterV2__factory.abi, ...errorAbis],
    chainId,
  }) as const;
export const UniswapSwapRouter02Config = (address: string, chainId?: any) =>
  ({
    address: address as `0x${string}`,
    abi: [...SwapRouter02__factory.abi, ...errorAbis],
    chainId,
  }) as const;
