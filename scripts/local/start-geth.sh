#!/bin/bash
_SCRIPT_DIR=$(dirname "$(readlink -f "$0")")
_ROOT_DIR=$(dirname "$_SCRIPT_DIR")
_ROOT_DIR=$(dirname "$_ROOT_DIR") # 2 depth

cd $_ROOT_DIR

# geth env vars
GETH_MINER_GASLIMIT=${GETH_MINER_GASLIMIT:-100000000}
GETH_DEV_GASLIMIT=${GETH_DEV_GASLIMIT:-100000000}
GETH_TXPOOL_NOLOCALS=${GETH_TXPOOL_NOLOCALS:-true}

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

# 2. run geth node
cd $_ROOT_DIR/packages/contracts/geth-compose

./clean.sh # remove running containers and geth data
docker compose up -d

# wait for geth client to be ready
until nc -z 127.0.0.1 8545; do echo "Waiting for geth client init" && sleep 1; done

# 3. deploy contracts
# 3. deploy contracts
cd $_SCRIPT_DIR
HARDHAT_LOCALHOST_DONT_USE_JSONRPC_PROVIDER=true ./deploy-contracts.sh

# How to update block mining interval...?
# GETH_DEV_PERIOD=${GETH_DEV_PERIOD:-2}
# # execute miner_setRecommitInterval[$GETH_DEV_PERIOD]
# curl -X POST -H "Content-Type: application/json" --data '{"jsonrpc":"2.0","method":"miner_setRecommitInterval","params":['$GETH_DEV_PERIOD'],"id":1}' http://localhost:8545

# export deployed contract address/abi to {typechain,common} packages
cd $_ROOT_DIR/packages/contracts
SILENT=true ./export.ts

# build sub pacakges
cd $_ROOT_DIR
pnpm run --recursive --filter "./packages/{deployment,typechain,common,subgraph-client}" build

# 4. run mysql, redis
cd $_ROOT_DIR/packages/backends

# docker compose -f compose.local.yaml --env-file .env.local down -v --remove-orphans
DOCKER_BUILDKIT=1 COMPOSE_DOCKER_CLI_BUILD=1 docker compose -f compose.local.yaml --env-file .env.local up -d mysql redis

wait
