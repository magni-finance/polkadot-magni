import { networkNameToDirName } from '@IHB1-Foundation/magni-common';
import fs from 'fs';
import path from 'path';

import { default as CallWhitelist__coredao_testnet } from './coredao-testnet/params/call-whitelist.json';
import { default as CallWhitelist__hardhat } from './hardhat/params/call-whitelist.json';
import { default as CallWhitelist__moonbase_alpha } from './moonbase-alpha/params/call-whitelist.json';

export type CallWhitelistType = typeof CallWhitelist__hardhat | typeof CallWhitelist__coredao_testnet | typeof CallWhitelist__moonbase_alpha;

export type ConfigType = {
  networkName: string;
  callWhitelist: CallWhitelistType;
  isTestnet: boolean;
};

let _cachedConfig = undefined as Awaited<ReturnType<typeof getConfig>> | undefined;
export function getConfig(hreOrNetworkName: string | { network: { name: string } }): ConfigType {
  let networkName = typeof hreOrNetworkName === 'string' ? hreOrNetworkName : hreOrNetworkName.network.name;
  if (networkName === 'localhost') networkName = 'hardhat';
  if (_cachedConfig && _cachedConfig.networkName === networkName) return _cachedConfig;

  const networkDir = path.join(__dirname, networkNameToDirName(networkName));
  if (!fs.existsSync(networkDir)) throw new Error(`Cannot find network directory: ${networkDir}`);

  // const paramsDir = path.join(networkDir, 'params');
  // if (!fs.existsSync(paramsDir)) throw new Error(`Cannot find network/params directory: ${paramsDir}`);

  // TODO: consider HARDHAT_FORK_NETWORK_NAME
  const config: ConfigType | undefined =
    networkName === 'hardhat'
      ? {
          networkName,
          callWhitelist: CallWhitelist__hardhat,
          isTestnet: true,
        }
      : networkName === 'coredao-testnet'
        ? {
            networkName,
            callWhitelist: CallWhitelist__coredao_testnet,
            isTestnet: true,
          }
        : networkName === 'kaia-testnet'
          ? {
              networkName,
              // empty callWhitelist for kaia-testnet (because handled just after deploy cauldron)
              callWhitelist: {
                values: [],
              } as any,
              isTestnet: true,
            }
          : networkName === 'moonbase-alpha'
            ? {
                networkName,
                callWhitelist: CallWhitelist__moonbase_alpha,
                isTestnet: true,
              }
            : undefined;

  if (!config) throw new Error(`Config not found for network: ${networkName}`);

  return (_cachedConfig = config);
}
