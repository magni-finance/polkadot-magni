#!/usr/bin/env node_modules/.bin/ts-node

/**
 * This script exports
 *  - ABI files: @IHB1-Foundation/magni-common/abi
 *  - Contract addresses: @IHB1-Foundation/magni-deployment/data
 */
import { NetworkData, networkNameToDirName } from '@IHB1-Foundation/magni-common';
import { gray, yellow } from 'ansi-colors';
import Bluebird from 'bluebird';
import * as fs from 'fs';
import * as glob from 'glob';
import { pick } from 'lodash';
import * as path from 'path';
import * as rimraf from 'rimraf';
import * as tar from 'tar';
import * as zlib from 'zlib';

const WORKSPACE_ROOT_DIR = path.join(__dirname, '../..');

const ARTIFACTS_DIR = path.join(__dirname, 'artifacts');
const EXTERNAL_ARTIFACTS_DIR = path.join(__dirname, 'external-artifacts');
const DATA_DIR = path.join(__dirname, 'data');
const LIB_DIR = path.join(__dirname, 'lib');

const TYPECHAIN_PKG_DIR = path.join(__dirname, '../typechain');
const TYPECHAIN_ABI_DIR = path.join(TYPECHAIN_PKG_DIR, 'abi');
const TYPECHAIN_SRC_DIR = path.join(TYPECHAIN_PKG_DIR, 'src');

const DEPLOYMENT_PKG_DIR = path.join(__dirname, '../deployment');
const DEPLOYMENT_DATA_DIR = path.join(DEPLOYMENT_PKG_DIR, 'data');

const SUBGRAPH_CONTRACT_NAMES = ['OracleAdminRegistry', 'DTokenNft', 'DTokenNftMinter', 'DVXMultiCollatDiamond', 'AccountFactory'];

// key: artifact name, value: contract names
const ARTIFACT_NAME_BY_CONTRACT_NAMES = {
  MockERC20: ['MockWETH', 'MockDAI', 'MockUSDC', 'MockBTC', 'MockWCORE', 'MockWKAIA', 'MockgcKAIA'],
  MockLST: ['MockLBTC', 'MockwstETH', 'MocklstBTC', 'MockwgcKAIA', 'MockbfBTC'],
  STCore: ['MockstCORE'],
};
function getArtifactNameByContractName(contractName: string) {
  for (const [artifactName, contractNames] of Object.entries(ARTIFACT_NAME_BY_CONTRACT_NAMES)) {
    if (contractNames.includes(contractName)) {
      return artifactName;
    }
  }
  return contractName.split('__')[0];
}

if (process.env.SILENT === 'true') {
  console.log = () => {};
  // console.error = () => {};
}

const SHOULD_SKIP = process.env.SKIP_EXPORT?.match(/y|true|1/);

async function exportABI() {
  const TYPECHAIN_TAR_FILE = path.join(TYPECHAIN_PKG_DIR, 'abi.tar.gz');
  const TEMP_ABI_DIR = path.join(__dirname, '.temp-abi');

  // Delete old tar file and temp directory
  if (fs.existsSync(TYPECHAIN_TAR_FILE)) {
    fs.unlinkSync(TYPECHAIN_TAR_FILE);
  }
  rimraf.rimrafSync(TEMP_ABI_DIR);

  console.log('Processing ABI files...');

  const ignorePattern = [
    /\.dbg\./,
    /build-info/,
    // libs
    /^hardhat/i,
    /^solmate/i,
    /^@boringcrypto/i,
  ];

  // get the list of artifacts
  const files = glob.sync(path.join(ARTIFACTS_DIR, '**/*.json')).filter((file) => {
    const relPath = path.relative(ARTIFACTS_DIR, file);

    if (ignorePattern.some((pattern) => pattern.test(relPath))) return false;

    return true;
  });

  console.log('Processing %s artifact files', files.length);

  // Process abi from artifacts to temp directory
  await Promise.all(
    files.map(async (file) => {
      const newFile = file.replace(ARTIFACTS_DIR, TEMP_ABI_DIR);
      ensureDirectoryExistence(newFile);

      // Read the JSON file
      const fileContent = JSON.parse(await fs.promises.readFile(file, 'utf-8'));

      // Extract the abi from the JSON content
      const abi = JSON.stringify(fileContent.abi, null, 2);

      // Write the new ABI file to temp directory
      await fs.promises.writeFile(newFile, abi);
    }),
  );

  // Process abi from external artifacts dir
  // Use follow: true to follow symlinks
  const externalFiles = glob.sync(path.join(EXTERNAL_ARTIFACTS_DIR, '**/*.json'), { follow: true }).filter((file) => {
    const relPath = path.relative(EXTERNAL_ARTIFACTS_DIR, file);
    if (ignorePattern.some((pattern) => pattern.test(relPath))) return false;
    return true;
  });

  console.log('Processing %s external artifact files', externalFiles.length);

  await Promise.all(
    externalFiles.map(async (file) => {
      const newFile = file.replace(EXTERNAL_ARTIFACTS_DIR, TEMP_ABI_DIR);
      ensureDirectoryExistence(newFile);

      // Read the JSON file
      const fileContent = JSON.parse(await fs.promises.readFile(file, 'utf-8'));

      // Extract the abi from the JSON content
      const abi = JSON.stringify(fileContent.abi, null, 2);

      // Write the new ABI file to temp directory
      await fs.promises.writeFile(newFile, abi);
    }),
  );

  // Create tar.gz archive from temp directory
  console.log('Creating tar archive...');
  await tar.c(
    {
      gzip: true,
      file: TYPECHAIN_TAR_FILE,
      cwd: TEMP_ABI_DIR,
    },
    ['.'],
  );

  // Clean up temp directory
  rimraf.rimrafSync(TEMP_ABI_DIR);

  console.log(gray(`Created ABI archive: ${TYPECHAIN_TAR_FILE.replace(WORKSPACE_ROOT_DIR, '')}`));

  // Log archive size
  const stats = fs.statSync(TYPECHAIN_TAR_FILE);
  const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);
  console.log(gray(`Archive size: ${fileSizeMB} MB`));
}

async function exportContractAddress() {
  const NETWORK_NAMES = Object.keys(NetworkData);
  for (const networkName of Array.from(NETWORK_NAMES)) {
    if (networkName !== 'hardhat') {
      NETWORK_NAMES.push(`hardhat-${networkName}`); // forked network
    }
  }

  type SubgraphNetworkDataType = { [contractName: string]: { address: string; startBlock: number } };
  type SubgraphNetworksDataType = { [network: string]: SubgraphNetworkDataType };
  const subgraphNetworksData: SubgraphNetworksDataType = {};

  await Bluebird.mapSeries(NETWORK_NAMES, async (networkName) => {
    const networkDirName = networkNameToDirName(networkName);
    const networkDir = path.join(DATA_DIR, networkDirName);
    if (!fs.existsSync(networkDir)) {
      console.error(yellow(`Network directory not found: ${networkDir}`));
      return;
    }

    const contractJsonFile = path.join(networkDir, 'contract.json');
    if (!fs.existsSync(contractJsonFile)) {
      console.error(yellow(`Contract JSON file not found: ${contractJsonFile}`));
      return;
    }

    const tokenJsonFile = path.join(networkDir, 'token.json');
    if (!fs.existsSync(tokenJsonFile)) {
      console.error(yellow(`Token JSON file not found: ${tokenJsonFile}`));
      return;
    }

    const contractData: { [contractName: string]: { address: string; blockNumber: number } } = JSON.parse(
      await fs.promises.readFile(contractJsonFile, 'utf-8'),
    );
    const contractNames = Object.keys(contractData);
    const filteredContractNames = contractNames.filter((name) => !name.endsWith('__Proxy') && !name.endsWith('__Implementation'));
    const filteredContractData = pick(contractData, filteredContractNames);

    const targetNetworkDir = path.join(DEPLOYMENT_DATA_DIR, networkDirName);
    await fs.promises.mkdir(targetNetworkDir, { recursive: true });

    const targetContractJsonFile = path.join(targetNetworkDir, 'contract.json');
    const targetTokenJsonFile = path.join(targetNetworkDir, 'token.json');

    // [dex-deployment] copy contract.json, token.json
    await fs.promises.writeFile(targetContractJsonFile, JSON.stringify(filteredContractData, null, 2) + '\n', 'utf-8');
    await fs.promises.copyFile(tokenJsonFile, targetTokenJsonFile);

    // Copy uniswap-deployment.json if it exists
    const uniswapDeploymentFile = path.join(networkDir, 'uniswap-deployment.json');
    if (fs.existsSync(uniswapDeploymentFile)) {
      const targetUniswapDeploymentFile = path.join(targetNetworkDir, 'uniswap-deployment.json');
      await fs.promises.copyFile(uniswapDeploymentFile, targetUniswapDeploymentFile);
      console.log(gray(`Copied uniswap-deployment.json to ${targetUniswapDeploymentFile.replace(WORKSPACE_ROOT_DIR, '')}`));
    }

    // generate subgraph networks.json partial data
    const subgraphNetworkData: SubgraphNetworkDataType = filteredContractNames
      .filter((m) => SUBGRAPH_CONTRACT_NAMES.includes(m))
      .reduce((acc, contractName) => {
        const contract = contractData[contractName];
        if (contract) {
          acc[contractName] = { address: contract.address, startBlock: contract.blockNumber };
        }
        return acc;
      }, {} as SubgraphNetworkDataType);
    subgraphNetworksData[networkDirName === 'hardhat' ? 'localhost' : networkDirName] = subgraphNetworkData;

    // [contracts/lib/load-contracts.ts]
    const contractLoaderFile = path.join(LIB_DIR, 'load-contracts.ts');
    const contractLoaderContent = await fs.promises.readFile(contractLoaderFile, 'utf-8');
    const contractLoaderLines = contractLoaderContent.split('\n');
    const placeHolder = `// PLACEHOLDER::loadContracts::${networkDirName}`;
    const placeHolderStartIndex = contractLoaderLines.map((l) => l.trim()).indexOf(placeHolder);
    const placeHolderEndIndex = contractLoaderLines.map((l) => l.trim()).indexOf(placeHolder, placeHolderStartIndex + 1);
    if (placeHolderStartIndex > 0 && placeHolderEndIndex > 0) {
      let replacement = '';
      filteredContractNames.forEach((contractName) => {
        const artifactName = getArtifactNameByContractName(contractName);
        replacement += `    ${contractName}: await hre.ethers.getContractAt("${artifactName}", getContractAddress("${contractName}")), // prettier-ignore\n`;
      });
      const newLines = [...contractLoaderLines.slice(0, placeHolderStartIndex + 1), replacement, ...contractLoaderLines.slice(placeHolderEndIndex)];
      const newContent = newLines.join('\n');
      await fs.promises.writeFile(contractLoaderFile, newContent, 'utf-8');
    } else {
      console.error(yellow(`Placeholder not found: ${placeHolder}`));
    }
  });

  const subgraphNetworkFile = path.join(WORKSPACE_ROOT_DIR, 'subgraph/networks.json');
  fs.mkdirSync(path.dirname(subgraphNetworkFile), { recursive: true });
  await fs.promises.writeFile(subgraphNetworkFile, JSON.stringify(subgraphNetworksData, null, 2) + '\n', 'utf-8');

  // TODO: implement this function after contract address json file scheme is finalized.
  // NETWORKS.forEach((network) => {
  //   console.log(`Network: ${network}`);

  //   const networkFilePath = `data/${network}.json`;
  //   if (fs.existsSync(networkFilePath)) {
  //     const networkData = JSON.parse(fs.readFileSync(networkFilePath, "utf-8"));

  //     const networkDataExceptDVX = Object.keys(networkData).reduce(
  //       (acc, key) =>
  //         key.includes("dvx") ? acc : { ...acc, [key]: networkData[key] },
  //       {},
  //     );

  //     DVX_ENVS.forEach((dvxEnv) => {
  //       const fileName = dvxEnv.replace(/dvx-/, "") + ".json";
  //       const dvxData = networkData[dvxEnv];
  //       if (!dvxData) return;

  //       const targetFilePath = `dvx-contract-deployments/${network}/${fileName}`;
  //       const targetData = {
  //         ...networkDataExceptDVX,
  //         dvx: dvxData,
  //       };

  //       ensureDirectoryExistence(targetFilePath);
  //       fs.writeFileSync(targetFilePath, JSON.stringify(targetData, null, 2));
  //       console.log(gray(` > ${targetFilePath}`));
  //     });
  //   } else {
  //     console.error(`Network file not found: ${networkFilePath}`);
  //   }
  // });
}

// Utility to ensure the directory exists
function ensureDirectoryExistence(filePath: string) {
  const dirname = path.dirname(filePath);
  if (!fs.existsSync(dirname)) {
    fs.mkdirSync(dirname, { recursive: true });
  }
}

const main = async () => {
  await exportABI();
  await exportContractAddress();
};

if (!SHOULD_SKIP) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
