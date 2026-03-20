import hre, { ethers } from 'hardhat';

import { Addressable, ZeroAddress, ZeroHash, getAddress, getBigInt } from 'ethers';

import { getContractAddress, getContractAddressOrUndefined, isContractExists } from '@lib/address-book';
import { red } from 'ansi-colors';
import { uniq } from 'lodash';

export * from './createNonProxyContractDeployFunction';
export * from './createTransparentProxyContractDeployFunction';
export * from './createUUPSProxyContractDeployFunction';
export * from './types';

// return { [libraryName: string]: FullQualifiedName }
export async function getLibraryReferences(contractName: string): Promise<{
  [name: string]: string;
}> {
  const fqNames = await getLibraryReferenceFullyQualifiedNames(contractName);

  const res = uniq(fqNames).reduce(
    (acc, fullyQualifiedName) => {
      const [file, name] = fullyQualifiedName.split(':');
      // acc[name] ??= getContractAddress(name);
      acc[fullyQualifiedName] ??= getContractAddress(name);

      return acc;
    },
    {} as {
      [name: string]: string;
    },
  );

  if (Object.keys(res).length > 0) {
    console.log(red(`Contract (${contractName}) uses libraries:\n%s`), JSON.stringify(res, null, 2));
  }

  return res;
}

export async function getLibraryReferenceFullyQualifiedNames(contractName: string): Promise<string[]> {
  const artifact = await hre.artifacts.readArtifact(contractName);
  const { linkReferences } = artifact;
  const files = Object.keys(linkReferences);
  const fullyQualifiedNames = files
    .map((file) => Object.keys(linkReferences[file]).map((name) => `${file}:${name}`))
    .flat()
    .sort();

  return fullyQualifiedNames;
}

export async function getProxyImplementation(proxy: Addressable | string): Promise<string> {
  // // TransparentUpgradeableProxy
  // const proxyAdmin = await ethers.getContractAt("ProxyAdmin", getContractAddress("ProxyAdmin"));
  // if ((await proxyAdmin.getProxyImplementation(proxy)) !== ZeroAddress) {
  //   console.log("Transparent Proxy initialized");
  //   return await proxyAdmin.getProxyImplementation(proxy);
  // }

  // ERC1967Proxy - implementation slot
  const implSlot = '0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc';
  const implValue = await ethers.provider.getStorage(proxy, implSlot);
  if (implValue !== ZeroHash) {
    console.log('ERC1967Proxy - implementation slot is non-zero', implValue);
    return getAddress('0x' + implValue.slice(-40));
  }

  // ERC1967Proxy - beacon slot
  const beaconSlot = '0xa3f0ad74e5423aebfd80d3ef4346578335a9a72aeaee59ff6cb3582b35133d50';
  const beaconValue = await ethers.provider.getStorage(proxy, beaconSlot);
  if (beaconValue !== ZeroHash) {
    console.log('ERC1967Proxy - beacon slot is non-zero', beaconValue);
    const beaconAddress = getAddress('0x' + beaconValue.slice(-40));
    const beacon = await ethers.getContractAt('IBeacon', beaconAddress);
    return await beacon.implementation();
  }

  const proxyAddress = typeof proxy === 'string' ? proxy : await proxy.getAddress();

  throw new Error(`Proxy is not initialized: ${proxyAddress}`);
}
// export async function isProxyInitialized(proxy: Addressable): Promise<boolean> {
//   // TransparentUpgradeableProxy
//   const proxyAdmin = await ethers.getContractAt("ProxyAdmin", getContractAddress("ProxyAdmin"));
//   if ((await proxyAdmin.getProxyImplementation(proxy)) !== ZeroAddress) {
//     console.log("Transparent Proxy initialized");
//     return true;
//   }

//   // ERC1967Proxy - implementation slot
//   const implSlot = "0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc";
//   if (getBigInt(await ethers.provider.getStorage(proxy, implSlot)) !== 0n) {
//     console.log("ERC1967Proxy - implementation slot is non-zero");
//     return true;
//   }

//   // ERC1967Proxy - beacon slot
//   const beaconSlot = "0xa3f0ad74e5423aebfd80d3ef4346578335a9a72aeaee59ff6cb3582b35133d50";
//   if (getBigInt(await ethers.provider.getStorage(proxy, beaconSlot)) !== 0n) {
//     console.log("ERC1967Proxy - beacon slot is non-zero");
//     return true;
//   }

//   return false;
// }

export async function getDiamondInitialized(): Promise<number> {
  const diamondAddress = getContractAddress('DVXMultiCollatDiamond');
  const storage = await ethers.provider.getStorage(diamondAddress, 0);
  return Number(getBigInt(storage) & BigInt('0xff')); // get least significant 8 bits
}
