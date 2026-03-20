#!/bin/bash
_SCRIPT_DIR=$(dirname "$(readlink -f "$0")")
_ROOT_DIR=$(dirname "$_SCRIPT_DIR")
_ROOT_DIR=$(dirname "$_ROOT_DIR") # 2 depth

cd $_ROOT_DIR/packages/contracts

./clear-hardhat-contract-address.sh

for script in deploy/hardhat/*.ts; do
  pnpm hardhat run $script --network localhost
done
