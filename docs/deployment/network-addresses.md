# Network Addresses

- [Contract Address Format](#contract-address-format)
- [Ethereum Mainnet](#ethereum-mainnet)
- [Arbitrum One](#arbitrum-one)
- [Sepolia Testnet](#sepolia-testnet)
- [Local Development](#local-development)
- [Address Utilities](#address-utilities)
  - [Frontend Integration](#frontend-integration)
  - [Contract Instance Creation](#contract-instance-creation)
  - [Address Validation](#address-validation)
- [Multi-Chain Configuration](#multi-chain-configuration)
- [Deployment Status](#deployment-status)
  - [Current Status](#current-status)
  - [Update Process](#update-process)
  - [Address Update Commands](#address-update-commands)

This document contains the deployed contract addresses for Magni Finance across different blockchain networks.

## Contract Address Format

All addresses are provided in the following format:

```typescript
interface DeployedContracts {
  // Core Infrastructure
  Registry: string;
  CallWhitelist: string;
  AccountFactory: string;
  AccountImplementation: string;
  MagniBTC: string;

  // Market Contracts
  ERC4626Cauldron: string;
  SimpleCauldron: string;
  SmartChefCauldron: string;

  // Adapter Contracts
  ERC4626Adapter: string;
  SimpleAdapter: string;
  SmartChefAdapter: string;

  // Strategy Contracts
  MockERC4626Strategy: string;
  MockSmartChefStrategy: string;

  // Oracle Contracts
  MockPriceOracle: string;
  ChainlinkOracle?: string;
}
```

## Ethereum Mainnet

**Network ID**: 1 **Chain ID**: 1 **Block Explorer**: https://etherscan.io/

```typescript
export const ethereumAddresses: DeployedContracts = {
  // Core Infrastructure
  Registry: "0x0000000000000000000000000000000000000000", // To be deployed
  CallWhitelist: "0x0000000000000000000000000000000000000000",
  AccountFactory: "0x0000000000000000000000000000000000000000",
  AccountImplementation: "0x0000000000000000000000000000000000000000",
  MagniBTC: "0x0000000000000000000000000000000000000000",

  // Market Contracts
  ERC4626Cauldron: "0x0000000000000000000000000000000000000000",
  SimpleCauldron: "0x0000000000000000000000000000000000000000",
  SmartChefCauldron: "0x0000000000000000000000000000000000000000",

  // Adapter Contracts
  ERC4626Adapter: "0x0000000000000000000000000000000000000000",
  SimpleAdapter: "0x0000000000000000000000000000000000000000",
  SmartChefAdapter: "0x0000000000000000000000000000000000000000",

  // Strategy Contracts (not deployed on mainnet)
  MockERC4626Strategy: "",
  MockSmartChefStrategy: "",

  // Oracle Contracts
  MockPriceOracle: "",
  ChainlinkOracle: "0x0000000000000000000000000000000000000000",
};
```

## Arbitrum One

**Network ID**: 42161 **Chain ID**: 42161 **Block Explorer**: https://arbiscan.io/

```typescript
export const arbitrumAddresses: DeployedContracts = {
  // Core Infrastructure
  Registry: "0x0000000000000000000000000000000000000000", // To be deployed
  CallWhitelist: "0x0000000000000000000000000000000000000000",
  AccountFactory: "0x0000000000000000000000000000000000000000",
  AccountImplementation: "0x0000000000000000000000000000000000000000",
  MagniBTC: "0x0000000000000000000000000000000000000000",

  // Market Contracts
  ERC4626Cauldron: "0x0000000000000000000000000000000000000000",
  SimpleCauldron: "0x0000000000000000000000000000000000000000",
  SmartChefCauldron: "0x0000000000000000000000000000000000000000",

  // Adapter Contracts
  ERC4626Adapter: "0x0000000000000000000000000000000000000000",
  SimpleAdapter: "0x0000000000000000000000000000000000000000",
  SmartChefAdapter: "0x0000000000000000000000000000000000000000",

  // Strategy Contracts (not deployed on mainnet)
  MockERC4626Strategy: "",
  MockSmartChefStrategy: "",

  // Oracle Contracts
  MockPriceOracle: "",
  ChainlinkOracle: "0x0000000000000000000000000000000000000000",
};
```

## Sepolia Testnet

**Network ID**: 11155111 **Chain ID**: 11155111 **Block Explorer**: https://sepolia.etherscan.io/

```typescript
export const sepoliaAddresses: DeployedContracts = {
  // Core Infrastructure
  Registry: "0x0000000000000000000000000000000000000000", // To be deployed
  CallWhitelist: "0x0000000000000000000000000000000000000000",
  AccountFactory: "0x0000000000000000000000000000000000000000",
  AccountImplementation: "0x0000000000000000000000000000000000000000",
  MagniBTC: "0x0000000000000000000000000000000000000000",

  // Market Contracts
  ERC4626Cauldron: "0x0000000000000000000000000000000000000000",
  SimpleCauldron: "0x0000000000000000000000000000000000000000",
  SmartChefCauldron: "0x0000000000000000000000000000000000000000",

  // Adapter Contracts
  ERC4626Adapter: "0x0000000000000000000000000000000000000000",
  SimpleAdapter: "0x0000000000000000000000000000000000000000",
  SmartChefAdapter: "0x0000000000000000000000000000000000000000",

  // Strategy Contracts (test deployment)
  MockERC4626Strategy: "0x0000000000000000000000000000000000000000",
  MockSmartChefStrategy: "0x0000000000000000000000000000000000000000",

  // Oracle Contracts
  MockPriceOracle: "0x0000000000000000000000000000000000000000",
  ChainlinkOracle: "0x0000000000000000000000000000000000000000",
};
```

## Local Development

**Network ID**: 31337 (Hardhat) **Chain ID**: 31337

_Note: Local development addresses change with each deployment. Use the latest deployment export._

```typescript
export const localAddresses: DeployedContracts = {
  // Addresses populated from latest deployment
  // Check deployments/localhost/ for current addresses
  Registry: "0x...", // Dynamic
  CallWhitelist: "0x...",
  AccountFactory: "0x...",
  AccountImplementation: "0x...",
  MagniBTC: "0x...",

  ERC4626Cauldron: "0x...",
  SimpleCauldron: "0x...",
  SmartChefCauldron: "0x...",

  ERC4626Adapter: "0x...",
  SimpleAdapter: "0x...",
  SmartChefAdapter: "0x...",

  MockERC4626Strategy: "0x...",
  MockSmartChefStrategy: "0x...",

  MockPriceOracle: "0x...",
  ChainlinkOracle: "",
};
```

## Address Utilities

### Frontend Integration

```typescript
// utils/addresses.ts
import {
  ethereumAddresses,
  arbitrumAddresses,
  sepoliaAddresses,
} from "../config/addresses";

export function getContractAddresses(chainId: number): DeployedContracts {
  switch (chainId) {
    case 1:
      return ethereumAddresses;
    case 42161:
      return arbitrumAddresses;
    case 11155111:
      return sepoliaAddresses;
    default:
      throw new Error(`Unsupported chain ID: ${chainId}`);
  }
}

export function getContractAddress(
  chainId: number,
  contractName: keyof DeployedContracts,
): string {
  const addresses = getContractAddresses(chainId);
  const address = addresses[contractName];

  if (!address) {
    throw new Error(
      `Contract ${contractName} not deployed on chain ${chainId}`,
    );
  }

  return address;
}
```

### Contract Instance Creation

```typescript
// utils/contracts.ts
import { ethers } from "ethers";
import { getContractAddress } from "./addresses";

// ABI imports
import RegistryABI from "../abis/Registry.json";
import CauldronABI from "../abis/Cauldron.json";
import MagniBTCABI from "../abis/MagniBTC.json";

export function getRegistryContract(
  chainId: number,
  provider: ethers.Provider,
) {
  const address = getContractAddress(chainId, "Registry");
  return new ethers.Contract(address, RegistryABI, provider);
}

export function getCauldronContract(
  chainId: number,
  cauldronType: string,
  provider: ethers.Provider,
) {
  const contractName = `${cauldronType}Cauldron` as keyof DeployedContracts;
  const address = getContractAddress(chainId, contractName);
  return new ethers.Contract(address, CauldronABI, provider);
}

export function getMagniBTCContract(
  chainId: number,
  provider: ethers.Provider,
) {
  const address = getContractAddress(chainId, "MagniBTC");
  return new ethers.Contract(address, MagniBTCABI, provider);
}
```

### Address Validation

```typescript
// utils/validation.ts
import { ethers } from "ethers";

export function validateAddress(address: string): boolean {
  try {
    return ethers.isAddress(address) && address !== ethers.ZeroAddress;
  } catch {
    return false;
  }
}

export function validateDeployment(addresses: DeployedContracts): string[] {
  const errors: string[] = [];

  const coreContracts = [
    "Registry",
    "CallWhitelist",
    "AccountFactory",
    "MagniBTC",
  ];

  for (const contractName of coreContracts) {
    const address = addresses[contractName as keyof DeployedContracts];
    if (!validateAddress(address)) {
      errors.push(`Invalid address for ${contractName}: ${address}`);
    }
  }

  return errors;
}
```

## Multi-Chain Configuration

```typescript
// config/chains.ts
export interface ChainConfig {
  chainId: number;
  name: string;
  rpcUrl: string;
  blockExplorer: string;
  addresses: DeployedContracts;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
}

export const supportedChains: ChainConfig[] = [
  {
    chainId: 1,
    name: "Ethereum",
    rpcUrl: process.env.ETHEREUM_RPC_URL || "",
    blockExplorer: "https://etherscan.io",
    addresses: ethereumAddresses,
    nativeCurrency: {
      name: "Ether",
      symbol: "ETH",
      decimals: 18,
    },
  },
  {
    chainId: 42161,
    name: "Arbitrum One",
    rpcUrl: process.env.ARBITRUM_RPC_URL || "",
    blockExplorer: "https://arbiscan.io",
    addresses: arbitrumAddresses,
    nativeCurrency: {
      name: "Ether",
      symbol: "ETH",
      decimals: 18,
    },
  },
  {
    chainId: 11155111,
    name: "Sepolia",
    rpcUrl: process.env.SEPOLIA_RPC_URL || "",
    blockExplorer: "https://sepolia.etherscan.io",
    addresses: sepoliaAddresses,
    nativeCurrency: {
      name: "SepoliaETH",
      symbol: "SEP",
      decimals: 18,
    },
  },
];
```

## Deployment Status

### Current Status

| Network  | Status     | Last Deploy | Version |
| -------- | ---------- | ----------- | ------- |
| Ethereum | 🔄 Pending | -           | -       |
| Arbitrum | 🔄 Pending | -           | -       |
| Sepolia  | 🔄 Pending | -           | -       |

### Update Process

1. Deploy contracts using deployment scripts
2. Update addresses in this file
3. Run address validation
4. Update frontend configuration
5. Generate TypeChain types
6. Verify contracts on block explorers

### Address Update Commands

```bash
# Export deployment addresses
pnpm hardhat export --network ethereum --export deployments/ethereum.json

# Update addresses file
pnpm run update-addresses

# Validate addresses
pnpm run validate-addresses

# Generate types
pnpm run build:types
```

---

**Note**: This file is automatically updated during deployments. Manual changes should be avoided to prevent inconsistencies.

**Last Updated**: Deployment pending **Next Review**: After mainnet deployment
