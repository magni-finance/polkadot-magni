import hre, { ethers } from 'hardhat';

import {
  GenereateDeployTransactionFunctionType,
  createNonProxyContractDeployFunction,
  getLibraryReferenceFullyQualifiedNames,
  getLibraryReferences,
} from '@deploy/utils';
import { blue, gray, red } from 'ansi-colors';
import { glob, globSync } from 'glob';
import path from 'path';

export async function deployLibraries() {
  console.log(blue('Deploying libraries...'));

  const [FACET_NAMES, ACCOUNT_CONTRACT_NAMES, DTOKEN_CONTRACT_NAMES, ALL_LIBRARY_NAMES] = await Promise.all([
    glob(path.join(__dirname, '../../contracts/core/facets/**/*.sol')),
    glob(path.join(__dirname, '../../contracts/account/**/*.sol')),
    glob(path.join(__dirname, '../../contracts/token/**/*.sol')),
    glob(path.join(__dirname, '../../contracts/libraries/**/*.sol')),
  ]);

  // find libraries to deploy
  const ALL_CONTRACT_NAMES = [...FACET_NAMES, ...ACCOUNT_CONTRACT_NAMES, ...DTOKEN_CONTRACT_NAMES, ...ALL_LIBRARY_NAMES].map((f) => path.basename(f, '.sol'));
  ALL_CONTRACT_NAMES.sort();

  const facetArtifacts = await Promise.all(ALL_CONTRACT_NAMES.map((name) => hre.artifacts.readArtifact(name)));
  const libraryNameToDeploy = new Set<string>();
  facetArtifacts.forEach((artifact) => {
    const libraries = artifact.linkReferences;
    Object.entries(libraries).forEach(([libraryFileName, libraryLocationByName]) => {
      Object.keys(libraryLocationByName).forEach((libraryName) => {
        libraryNameToDeploy.add(libraryName);
      });
    });
  });

  // filter out libraries that are not used
  const LIBRARY_NAMES = ALL_LIBRARY_NAMES.map((f) => path.basename(f, '.sol')).filter((libraryName) => libraryNameToDeploy.has(libraryName));
  LIBRARY_NAMES.sort();

  // order by dependency
  // key: library name, value: fully qualified names that use the library
  const fqNamesByName: {
    [name: string]: string[];
  } = (await Promise.all(LIBRARY_NAMES.map((name) => getLibraryReferenceFullyQualifiedNames(name)))).reduce(
    (acc, refs, i) => {
      acc[LIBRARY_NAMES[i]] = refs;
      return acc;
    },
    {} as {
      [name: string]: string[];
    },
  );

  const nameToDeploy: string[] = [];
  const included = new Set<string>();
  const notIncluded = new Set<string>(LIBRARY_NAMES);
  const canInclude = (name: string) => {
    const fqNames = fqNamesByName[name];
    const names = fqNames.map((fqName) => fqName.split(':')[1]);

    return fqNames.length === 0 || names.every((name) => included.has(name));
  };
  while (included.size < LIBRARY_NAMES.length) {
    notIncluded.forEach((name) => {
      if (canInclude(name)) {
        included.add(name);
        nameToDeploy.push(name);
        notIncluded.delete(name);
      }
    });
  }

  nameToDeploy.forEach((name) => {
    console.log(gray(`  ${name}`));
  });

  // deploy libraries
  for (const name of nameToDeploy) {
    console.log(blue.bold(`Deploying library ${name}...`));

    const libraryRefs = await getLibraryReferences(name);

    // override console.log to suppress the output of factory creation error:
    // [Warning] Invalid Fragment {....}:  invalid type (argument="type", value="ILiquidityPool", code=INVALID_ARGUMENT, version=6.13.4)
    const _oldConsoleLog = console.log;
    console.log = () => {};
    const factory = await ethers.getContractFactory(name, {
      libraries: libraryRefs,
    });
    console.log = _oldConsoleLog;

    const deployTransaction = await factory.getDeployTransaction();

    const generateDeployTransactionFunction: GenereateDeployTransactionFunctionType<undefined> = () => ({ contractName: name, deployTransaction, factory });

    const deployFunction = createNonProxyContractDeployFunction(generateDeployTransactionFunction);
    const contract = await deployFunction(undefined);
    console.log(blue(`Deployed ${name} at ${contract.target}`));
  }
}
