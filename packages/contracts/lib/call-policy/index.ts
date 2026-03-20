import ethers, { getAddress, isAddress, isHexString } from 'ethers';

import { Contract, Method, Types, Value } from './types';

export type CallPolicyDataType = Types;
export type CallPolicyDataValueType = Value;

async function _getContractAddress(c: Contract): Promise<string> {
  if (c.address) {
    if (!isAddress(c.address)) throw new Error(`Invalid address: ${c.address} (name: ${c.name})`);

    return getAddress(c.address);
  }

  if (!c.name) throw new Error(`Invalid contract name: ${c.name}`);

  const { getContractAddress } = await import('@lib/address-book');

  return getContractAddress(c.name);
}

async function _getContractInterface(c: Contract): Promise<ethers.Interface> {
  const hre = await import('hardhat');

  const artifactName = c.artifact ? c.artifact : c.name ? c.name : undefined;

  if (artifactName === undefined) throw new Error(`contract.name or contract.artifact is required`);

  if (!(await hre.artifacts.artifactExists(artifactName))) {
    throw new Error(`Artifact not found: ${artifactName}`);
  }

  const artifact = await hre.artifacts.readArtifact(artifactName);
  return new hre.ethers.Interface(artifact.abi);
}

async function _getFunctionSelector(c: Contract, v: Omit<Method, 'allowedType'>): Promise<string> {
  if (v.selector) {
    if (!isHexString(v.selector, 4)) throw new Error(`Invalid function selector: ${v.selector}`);
    return v.selector;
  }

  if (!v.name) throw new Error(`Method name or signature is required`);

  const itf = await _getContractInterface(c);
  const f = itf.getFunction(v.name);
  if (!f) throw new Error(`Function not found: ${v.name}`);

  return f.selector;
}

export const CallPolicyUtils = {
  async getContractAddress(cOrV: Contract | Value): Promise<string> {
    if ('contract' in cOrV) return await _getContractAddress(cOrV.contract);
    return await _getContractAddress(cOrV);
  },

  async getFunctionSelector(cOrV: Contract | Value, v: Omit<Method, 'allowedType'>): Promise<string> {
    if ('contract' in cOrV) return await _getFunctionSelector(cOrV.contract, v);
    return await _getFunctionSelector(cOrV, v);
  },
};
