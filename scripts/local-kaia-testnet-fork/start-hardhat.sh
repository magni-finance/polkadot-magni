#!/bin/bash
_SCRIPT_DIR=$(dirname "$(readlink -f "$0")")
_ROOT_DIR=$(dirname "$_SCRIPT_DIR")
_ROOT_DIR=$(dirname "$_ROOT_DIR") # 2 depth

cd $_ROOT_DIR

# Function to handle signals
cleanup() {
  echo "Caught signal, killing child processes..."
  # Kill all child processes
  pkill -P $$
  exit 1
}

set -ex

# 1. build contracts
cd $_ROOT_DIR/packages/contracts
pnpm run build

# 2. run hardhat node
HARDHAT_AUTO_MINE=true NODE_OPTIONS=--max-old-space-size=8192 pnpm run node:kaia:testnet &

# wait for hardhat node to be ready
until nc -z 127.0.0.1 8545; do echo "Waiting for hardhat node" && sleep 1; done

# 3. deploy contracts
cd $_SCRIPT_DIR
./deploy-contracts.sh

# disable auto mine
curl -X POST -H "Content-Type: application/json" --data '{"jsonrpc":"2.0","method":"evm_setAutomine","params":[false],"id":1}' http://localhost:8545

# export deployed contract address/abi to {typechain,common} packages
cd $_ROOT_DIR/packages/contracts
SILENT=true ./export.ts

# build sub pacakges
cd $_ROOT_DIR
pnpm run --recursive --filter "./packages/{deployment,typechain,common,subgraph-client}" build

# # 3. run mysql, redis
# cd $_ROOT_DIR/packages/backends

# # docker compose -f compose.local.yaml --env-file .env.local down -v --remove-orphans
# DOCKER_BUILDKIT=1 COMPOSE_DOCKER_CLI_BUILD=1 docker compose -f compose.local.yaml --env-file .env.local up -d mysql redis

wait
