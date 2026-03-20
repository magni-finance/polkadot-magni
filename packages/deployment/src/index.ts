import { ContractType } from './contract-type';
import { TokenType } from './token-type';
import { UniswapDeploymentType } from './uniswap-deployment-type';

export type ContractDeploymentType = ContractType;
export type TokenDeploymentType = TokenType;
export { UniswapDeploymentType };

export type PerpDEXContractType = ContractType;
export type PerpDEXTokenType = TokenType;

export interface PerpDEXDeploymentType {
  contract: PerpDEXContractType;
  token: PerpDEXTokenType;
}

/**
 * @param networkDirName The network directory name to get the contract deployment for.
 *                       It should not contain ":". (use `networkNameToDirName()`)
 */
export async function getPerpDEXContractDeployment(networkDirName: string): Promise<PerpDEXDeploymentType> {
  const { default: contract } = await import(`../data/${networkDirName}/contract.json`);
  const { default: token } = await import(`../data/${networkDirName}/token.json`);
  return { contract, token };
}
