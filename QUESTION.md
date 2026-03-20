1. Which tools, extensions, plugins and support did you use when deploying a PolkaVM smart contract?

Hardhat + ethers.js v6, MetaMask, Moonbase Alpha faucet. Frontend: React + wagmi v2 + viem + Uniswap V3 SDK. CI/CD: GitHub Actions + Vercel.


2. What did you like about smart contracts on Polkadot?

xcAssets (xcDOT, xcvDOT from Bifrost, xcLDOT from Acala) arrive on Moonbeam as standard ERC20s via XCM — no bridge contract, no wrapped-token deployment. Magni's lending vaults accept these as collateral out of the box. Solidity code that works on Ethereum works here unchanged, but the collateral is natively cross-chain.


3. Any technical challenges?

Uniswap V3 isn't pre-deployed on Moonbase Alpha, so we deployed the full suite (Factory, Router, PositionManager, QuoterV2) ourselves — ~80M gas across 15 steps. Tick spacing for the 500 bps stable fee tier is 10, not 60; getting sqrtPriceX96 right for near-1:1 LST pairs took a few iterations. xcToken decimal handling (xcBTC = 8, xcDOT = 18) needed explicit tracking throughout the oracle and adapter layers.


4. Anything missing or hard to find in the documentation?

Canonical xcAsset addresses for Moonbase Alpha. The testnet equivalents of xcDOT, xcvDOT, xcLDOT aren't listed in one place — we ended up deploying MockERC20s with matching symbols. A single page mapping "mainnet xcAsset → testnet address or mock strategy" would save builders significant time.


5. Onboarding experience?

Smooth. Full EVM compatibility meant zero Solidity changes. The main lift was understanding which real-mainnet assets have testnet counterparts and which need mocks — that mental model took a day to build but isn't documented anywhere obvious.
