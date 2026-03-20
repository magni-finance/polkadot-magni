#!/usr/bin/env node_modules/.bin/ts-node
import { exec } from 'child_process';
import { unlink } from 'fs/promises';
import { glob } from 'glob';
import path from 'path';
import { promisify } from 'util';

const execAsync = promisify(exec);

const DATA_DIR = path.join(__dirname, 'data');
const NETWORK_DIRS = glob.sync(path.join(DATA_DIR, '*'));

async function main() {
  await Promise.all([
    unlink(path.join(__dirname, 'src/contract-type.ts')).catch(() => {}),
    unlink(path.join(__dirname, 'src/token-type.ts')).catch(() => {}),
    unlink(path.join(__dirname, 'src/uniswap-deployment-type.ts')).catch(() => {}),
  ]);

  const contractFiles: string[] = [];
  const tokenFiles: string[] = [];
  const uniswapFiles: string[] = [];

  NETWORK_DIRS.map(async (networkDir) => {
    const contractFile = path.join(networkDir, 'contract.json');
    const tokenFile = path.join(networkDir, 'token.json');
    const uniswapFile = path.join(networkDir, 'uniswap-deployment.json');

    contractFiles.push(contractFile);
    tokenFiles.push(tokenFile);
    uniswapFiles.push(uniswapFile);
  });

  const extra = `--no-maps --just-types --readonly`;

  const cmd1 = `pnpm quicktype ${contractFiles.map((f) => `--src ${f}`).join(' ')} --out src/contract-type.ts ${extra}`;
  const p1 = execAsync(cmd1);

  const cmd2 = `pnpm quicktype ${tokenFiles.map((f) => `--src ${f}`).join(' ')} --out src/token-type.ts ${extra}`;
  const p2 = execAsync(cmd2);

  const cmd3 = `pnpm quicktype ${uniswapFiles.map((f) => `--src ${f}`).join(' ')} --out src/uniswap-deployment-type.ts ${extra}`;
  const p3 = execAsync(cmd3);

  console.log(cmd1);
  console.log(cmd2);
  console.log(cmd3);

  await Promise.all([p1, p2, p3]);
}

main().catch(console.error);
