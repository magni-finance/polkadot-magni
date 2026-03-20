SUFFIX=""
if [ -n "$HARDHAT_FORK_NETWORK_NAME" ]; then
  SUFFIX="-$HARDHAT_FORK_NETWORK_NAME"
fi

rm -rf data/hardhat$SUFFIX/contract.json
echo "{}" >data/hardhat$SUFFIX/contract.json

rm -rf data/hardhat$SUFFIX/contract-history.json
echo "{}" >data/hardhat$SUFFIX/contract-history.json

rm -rf data/hardhat$SUFFIX/uniswap-deployment.json
echo "{}" >data/hardhat$SUFFIX/uniswap-deployment.json
