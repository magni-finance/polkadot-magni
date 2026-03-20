import { useChainId } from '@/hooks/useChainId';
// coredao-testnet
import { CauldronMap__coredao_testnet } from '@/network/coredao-testnet/cauldrons';
import { TokenMap__coredao_testnet } from '@/network/coredao-testnet/tokens';
// kaia-testnet
import { CauldronMap__kaia_testnet } from '@/network/kaia-testnet/cauldrons';
import { TokenMap__kaia_testnet } from '@/network/kaia-testnet/tokens';
// hardhat node forking kaia-testnet
import { CauldronMap__localhost_kaia_testnet } from '@/network/localhost-kaia-testnet/cauldrons';
import { TokenMap__localhost_kaia_testnet } from '@/network/localhost-kaia-testnet/tokens';
// hardhat node
import { CauldronMap__localhost } from '@/network/localhost/cauldrons';
import { TokenMap__localhost } from '@/network/localhost/tokens';
// moonbase-alpha
import { CauldronMap__moonbase_alpha } from '@/network/moonbase-alpha/cauldrons';
import { TokenMap__moonbase_alpha } from '@/network/moonbase-alpha/tokens';
// types
import type { CauldronMetadataType, TokenMetadataType } from '@/network/types';
import { FORK_NETWORK_NAME, config, coredao_testnet, kaia_testnet, localhost, moonbase_alpha } from '@/wagmi';

// coredao-testnet
import ContractMap__coredao_testnet from '@IHB1-Foundation/magni-deployment/data/coredao-testnet/contract.json';
import UniswapMap__coredao_testnet from '@IHB1-Foundation/magni-deployment/data/coredao-testnet/uniswap-deployment.json';
// hardhat node forking kaia-testnet
import ContractMap__localhost_kaia_testnet from '@IHB1-Foundation/magni-deployment/data/hardhat-kaia-testnet/contract.json';
import UniswapMap__localhost_kaia_testnet from '@IHB1-Foundation/magni-deployment/data/hardhat-kaia-testnet/uniswap-deployment.json';
// hardhat node
import ContractMap__localhost from '@IHB1-Foundation/magni-deployment/data/hardhat/contract.json';
import UniswapMap__localhost from '@IHB1-Foundation/magni-deployment/data/hardhat/uniswap-deployment.json';
// kaia-testnet
import ContractMap__kaia_testnet from '@IHB1-Foundation/magni-deployment/data/kaia-testnet/contract.json';
import UniswapMap__kaia_testnet from '@IHB1-Foundation/magni-deployment/data/kaia-testnet/uniswap-deployment.json';
// moonbase-alpha
import ContractMap__moonbase_alpha from '@IHB1-Foundation/magni-deployment/data/moonbase-alpha/contract.json';
import UniswapMap__moonbase_alpha from '@IHB1-Foundation/magni-deployment/data/moonbase-alpha/uniswap-deployment.json';
import React, { createContext, createElement, useContext, useMemo } from 'react';

const LOCALHOST = {
  contractMap: ContractMap__localhost,
  tokenMap: TokenMap__localhost,
  cauldronMap: CauldronMap__localhost,
  uniswapMap: UniswapMap__localhost,
} as const;
const LOCALHOST_KAIA_TESTNET = {
  contractMap: ContractMap__localhost_kaia_testnet,
  tokenMap: TokenMap__localhost_kaia_testnet,
  cauldronMap: CauldronMap__localhost_kaia_testnet,
  uniswapMap: UniswapMap__localhost_kaia_testnet,
};
const COREDAO_TESTNET = {
  contractMap: ContractMap__coredao_testnet,
  tokenMap: TokenMap__coredao_testnet,
  cauldronMap: CauldronMap__coredao_testnet,
  uniswapMap: UniswapMap__coredao_testnet,
} as const;
const KAIA_TESTNET = {
  contractMap: ContractMap__kaia_testnet,
  tokenMap: TokenMap__kaia_testnet,
  cauldronMap: CauldronMap__kaia_testnet,
  uniswapMap: UniswapMap__kaia_testnet,
} as const;
const MOONBASE_ALPHA = {
  contractMap: ContractMap__moonbase_alpha,
  tokenMap: TokenMap__moonbase_alpha,
  cauldronMap: CauldronMap__moonbase_alpha,
  uniswapMap: UniswapMap__moonbase_alpha,
} as const;

type ContractType = typeof LOCALHOST | typeof COREDAO_TESTNET | typeof LOCALHOST_KAIA_TESTNET | typeof KAIA_TESTNET | typeof MOONBASE_ALPHA;

export type ChainIdType = (typeof config.chains)[number]['id'];

////////////////////////////////////////////////////////////////////////
// Define react context / provider
////////////////////////////////////////////////////////////////////////

export const ContractContext = createContext<
  ContractType & {
    chainId: ChainIdType;
    chainName: string;
  }
>({
  chainId: localhost.id,
  chainName: localhost.name,
  ...LOCALHOST,
});

export type ContractProviderProps = object;

export function ContractProvider(parameters: React.PropsWithChildren<ContractProviderProps>) {
  const { children } = parameters;

  const { chainId } = useChainId();

  const chain =
    chainId === localhost.id
      ? localhost
      : chainId === coredao_testnet.id
        ? coredao_testnet
        : chainId === moonbase_alpha.id
          ? moonbase_alpha
          : kaia_testnet;

  const chainName = chain?.name;
  const map =
    chainId === localhost.id
      ? FORK_NETWORK_NAME === 'kaia-testnet'
        ? LOCALHOST_KAIA_TESTNET
        : LOCALHOST
      : chain?.id === coredao_testnet.id
        ? COREDAO_TESTNET
        : chain?.id === moonbase_alpha.id
          ? MOONBASE_ALPHA
          : KAIA_TESTNET;

  return createElement(
    ContractContext.Provider,
    {
      value: {
        chainId,
        chainName,
        ...map,
      },
    },
    children,
  );
}

export function useContractList() {
  const { chainId, chainName, contractMap, tokenMap, cauldronMap, uniswapMap } = useContext(ContractContext);

  const tokenList = useMemo((): TokenMetadataType[] => {
    return Object.values(tokenMap ?? {});
  }, [tokenMap]);

  const cauldronList = useMemo(
    () =>
      Object.entries(cauldronMap ?? {}).map(([key, value]): CauldronMetadataType & { name: string } => ({
        name: key,
        ...value,
      })),
    [cauldronMap],
  );
  // const tokenList = Object.entries(tokenMap ?? {}).map(([symbol, token]) => ({
  //   symbol,
  //   ...token,
  // }));

  // const cauldronList = Object.entries(cauldronMap ?? {}).map(([key, value]) => ({ name: key, ...value }));

  return { chainId, chainName, contractMap, tokenMap, tokenList, cauldronList, uniswapMap };
}
