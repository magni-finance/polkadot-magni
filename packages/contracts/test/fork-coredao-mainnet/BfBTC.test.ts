import { ethers } from 'hardhat';

import { parseEther } from 'ethers';

import { skipIfNotNetwork, snapshotHook } from '@test/utils';
import { IBfbtc } from '@typechain-types';

describe('BfBTC Contract State', function () {
  snapshotHook();

  let bfbtc: IBfbtc;

  beforeEach(async function () {
    skipIfNotNetwork.call(this, 'coredao-mainnet');

    bfbtc = await ethers.getContractAt('IBfbtc', '0xcdfb58c8c859cb3f62ebe9cf2767f9e036c7fb15');
  });

  /*

  Deposit & Withdrawal Functions (Critical for Collateral)

  For using BfBTC as collateral in Mount's lending protocol:

  - deposit(uint256 amount, uint256 minAmount) → Deposit underlying BTC to mint BfBTC
  - previewDeposit(uint256 amount) → Calculate expected BfBTC from deposit
  - requestWithdraw(uint256 amount) → Initiate withdrawal process
  - previewWithdraw(uint256 share, bool native) → Calculate withdrawal amounts/fees
  - claim(uint256[] memory withdrawIds) → Claim completed withdrawals

  Price & Ratio Functions (For Collateral Valuation)

  Essential for calculating collateral values:

  - currentRatio() → Get BTC:BfBTC exchange ratio
  - getLatestPrice(bool min) → Get current BTC price from oracle
  - ratio(uint256 epoch) → Historical ratio for specific epoch
  - underlyingPrice(uint256 epoch) → Historical BTC price

  Cross-Chain Functions (If Supporting Multi-Chain)

  LayerZero OFT functions for cross-chain transfers:

  - send(SendParam memory, MessagingFee memory, address) → Cross-chain send
  - quoteSend(SendParam memory, bool) → Get cross-chain fee quote
  - quoteOFT(SendParam memory) → Get OFT transfer details

  Fee & Limits Functions (For Risk Management)

  Important for protocol integration:

  - calculateFee(address user, uint256 amount, uint8 feeType) → Calculate fees
  - minDepositTokenAmount() → Minimum deposit threshold
  - minWithdrawBfbtcAmount() → Minimum withdrawal threshold
  - cooldownEpoches() → Withdrawal cooldown period

  Administrative Functions (Not for Direct Use)

  These would typically NOT be called by Mount Finance:
  - updateEpoch(), setFee(), setPause() → Admin only
  - initialize(), upgradeToAndCall() → Proxy management

  Integration Recommendations

  1. Collateral Management: Focus on balanceOf(), transfer(), and transferFrom() for basic collateral operations
  2. Value Calculation: Use currentRatio() and getLatestPrice() to determine BfBTC collateral value in USD/BTC terms
  3. Risk Parameters: Check minDepositTokenAmount() and cooldownEpoches() to align with Mount's risk management
  4. Fee Awareness: Use calculateFee() to account for BfBTC protocol fees in liquidation calculations
  5. Cross-Chain: If Mount supports multi-chain, integrate LayerZero send/receive functions
  */

  it('0x1a639e150d2210A4BE4a5F0857A9151B241E7AE4', async function () {
    const token = await ethers.getContractAt(
      '@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol:IERC20Metadata',
      '0x1a639e150d2210A4BE4a5F0857A9151B241E7AE4',
    );
    console.log(await token.symbol());
  });

  it('read states', async function () {
    console.log('decimalConversionRate', await bfbtc.decimalConversionRate()); // error: NOT_ACTIVATED
    console.log('oracle', await bfbtc.oracle()); // error: NOT_ACTIVATED
    console.log('decimals', await bfbtc.decimals());
    console.log('symbol', await bfbtc.symbol());
    console.log('token', await bfbtc.token());
    console.log('totalSupply', await bfbtc.totalSupply());

    console.log('sharedDecimals', await bfbtc.sharedDecimals());
    console.log('stalePriceDelay', await bfbtc.stalePriceDelay());

    console.log('underlyingAsset', await bfbtc.underlyingAsset());
    console.log('underlyingDecimals', await bfbtc.underlyingDecimals());
    console.log('underlyingWallet', await bfbtc.underlyingWallet());
    console.log('currentEpoch', await bfbtc.currentEpoch());
    console.log('currentRatio', await bfbtc.currentRatio());
    console.log('minDepositTokenAmount', await bfbtc.minDepositTokenAmount());
    console.log('minWithdrawBfbtcAmount', await bfbtc.minWithdrawBfbtcAmount());
    console.log('cooldownEpoches', await bfbtc.cooldownEpoches());

    const currentEpoch = await bfbtc.currentEpoch();

    console.log('getLatestPrice(true)', await bfbtc.getLatestPrice(true));
    console.log('getLatestPrice(false)', await bfbtc.getLatestPrice(false));
    console.log('ratio', await bfbtc.ratio(currentEpoch));
    console.log('underlyingPrice', await bfbtc.underlyingPrice(currentEpoch));

    console.log('previewDeposit(1e8)', await bfbtc.previewDeposit(1e8));
  });
});
