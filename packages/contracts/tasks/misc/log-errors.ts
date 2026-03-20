import { ErrorFragment, Interface, ethers } from 'ethers';

import { green } from 'ansi-colors';
import { merge } from 'lodash';

import { __scope } from './__scope';

__scope.task('log-errors', 'Log known errors').setAction(async (_, hre) => {
  const allFqNames = await hre.artifacts.getAllFullyQualifiedNames();
  const artifacts = await Promise.all(allFqNames.map(async (fqName) => await hre.artifacts.readArtifact(fqName)));
  const abiss = artifacts.map((artifact) => artifact.abi);
  const abis = abiss.flat().filter((abi) => abi.type === 'error');

  for (const abi of abis) {
    const ef = ErrorFragment.from(abi);
    const fullSignature = ef.format('full');
    const bytes4 = ethers.id(fullSignature).substring(0, 10);

    console.log(`${green(bytes4)}: ${ef.format('full')}`);
  }
});

__scope
  .task('decode-error', 'Decode error data')
  .addPositionalParam('data', 'Error data to decode')
  .setAction(async (taskArgs, hre) => {
    const { data } = taskArgs;
    if (!data || !data.startsWith('0x') || data.length < 10) {
      throw new Error('Invalid data');
    }

    const allFqNames = await hre.artifacts.getAllFullyQualifiedNames();
    const artifacts = await Promise.all(allFqNames.map(async (fqName) => await hre.artifacts.readArtifact(fqName)));
    const abiss = artifacts.map((artifact) => artifact.abi);
    const abis = abiss.flat().filter((abi) => abi.type === 'error');

    // Extract the error selector (first 4 bytes)
    const errorSelector = data.substring(0, 10);

    // Find matching error definition
    let matchedError = null;
    let errorInterface = null;

    for (const abi of abis) {
      const ef = ErrorFragment.from(abi);
      const fullSignature = ef.format('full');
      const bytes4 = ethers.id(fullSignature).substring(0, 10);

      if (bytes4 === errorSelector) {
        matchedError = ef;
        errorInterface = new Interface([abi]);
        break;
      }
    }

    if (!matchedError || !errorInterface) {
      console.log(`${green(errorSelector)}: Unknown error selector`);
      return;
    }

    console.log(`${green(errorSelector)}: ${matchedError.format('full')}`);

    if (matchedError.inputs.length > 0) {
      try {
        // Try ethers parseError first
        const decoded = errorInterface.parseError(data);
        if (decoded && decoded.args.length > 0) {
          console.log('Decoded parameters:');
          matchedError.inputs.forEach((input, index) => {
            const value = decoded.args[index];
            console.log(`  ${input.name || `param${index}`} (${input.type}): ${value}`);
          });
          return;
        }
      } catch {
        // Fall back to manual decoding
      }

      // Manual decoding for common types
      console.log('Decoded parameters:');
      const paramData = data.slice(10); // Remove selector
      let offset = 0;

      matchedError.inputs.forEach((input, index) => {
        if (paramData.length < offset + 64) {
          console.log(`  ${input.name || `param${index}`} (${input.type}): [insufficient data]`);
          return;
        }

        if (input.type === 'address') {
          const value = '0x' + paramData.slice(offset + 24, offset + 64);
          console.log(`  ${input.name || `param${index}`} (${input.type}): ${value}`);
          offset += 64;
        } else if (input.type === 'bytes4') {
          const value = '0x' + paramData.slice(offset, offset + 8);
          console.log(`  ${input.name || `param${index}`} (${input.type}): ${value}`);
          offset += 64; // bytes4 is still padded to 32 bytes
        } else if (input.type === 'uint256' || input.type === 'uint128' || input.type === 'uint64' || input.type === 'uint32') {
          const value = parseInt(paramData.slice(offset, offset + 64), 16);
          console.log(`  ${input.name || `param${index}`} (${input.type}): ${value}`);
          offset += 64;
        } else if (input.type === 'bool') {
          const value = parseInt(paramData.slice(offset + 62, offset + 64), 16) === 1;
          console.log(`  ${input.name || `param${index}`} (${input.type}): ${value}`);
          offset += 64;
        } else if (input.type === 'bytes32') {
          const value = '0x' + paramData.slice(offset, offset + 64);
          console.log(`  ${input.name || `param${index}`} (${input.type}): ${value}`);
          offset += 64;
        } else {
          console.log(`  ${input.name || `param${index}`} (${input.type}): [unsupported type for manual decode]`);
          offset += 64;
        }
      });
    } else {
      console.log('No parameters');
    }
  });
