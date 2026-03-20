#!/bin/bash
_SCRIPT_DIR=$(dirname "$(readlink -f "$0")")
_ROOT_DIR=$(dirname "$_SCRIPT_DIR")
_ROOT_DIR=$(dirname "$_ROOT_DIR") # 2 depth

set -ex

export VITE_FORK_NETWORK_NAME="kaia-testnet"

# 1. build contracts
cd $_ROOT_DIR/packages/frontend
pnpm run dev
