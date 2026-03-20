#!/bin/bash
_SCRIPT_DIR=$(dirname "$(readlink -f "$0")")
_ROOT_DIR=$(dirname "$_SCRIPT_DIR")
_ROOT_DIR=$(dirname "$_ROOT_DIR") # 2 depth

cd $_ROOT_DIR/packages/contracts


export HARDHAT_FORK_NETWORK_NAME="kaia-testnet"
export HARDHAT_FORKING_RPC_URL_ENV_VAR_NAME="KAIA_TESTNET_FOUNDATION_ARCHIVE_NODE_URL"
export VITE_FORK_NETWORK_NAME="kaia-testnet"

./clear-hardhat-contract-address.sh

for script in deploy/kaia-testnet/*.ts; do
  pnpm hardhat run $script --network localhost
done
