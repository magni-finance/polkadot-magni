import hre, { ethers } from 'hardhat';

import { MaxUint256, ZeroAddress, parseEther, parseUnits } from 'ethers';

import { expect } from 'chai';

import { BigIntMath } from '@IHB1-Foundation/magni-common';
import { getUniswapAddress } from '@deploy/uniswap/deploy';
import { anyValue } from '@nomicfoundation/hardhat-chai-matchers/withArgs';
import { mine } from '@nomicfoundation/hardhat-network-helpers';
import { TestContextType, deploy__hardhat, loadTestContext__hardhat } from '@test/hardhat/deploy';
import { getCollateralRatio, getTokenBalanceChange, setERC20Balance, skipIfNotNetwork, withSnapshot } from '@test/utils';
import { Account, Account__factory, UniswapV3Factory__factory } from '@typechain-types';

describe('SimpleCauldron (stKAIA)', function () {
  let context: TestContextType;

  beforeEach('deploy contracts', async function () {
    skipIfNotNetwork.call(this, 'hardhat');

    const deployed = await deploy__hardhat({ disableLog: true, disableTracer: true });
    if (!deployed) this.skip();
    context = await loadTestContext__hardhat();
  });

  it('simple test', async function () {
    const {
      contracts: {
        // common
        AccountFactory,
        Registry,
        MagniToken__mKAIA,
        MockWETH,
        MockstKAIA,
        CallWhitelist,

        // price oracle
        STKAIAPriceOracle,

        // cauldron
        SimpleCauldron__stKAIA,
        STKAIAAdapter,
      },
      accounts: {
        deployer,
        liquidator,
        users: [user],
      },
    } = context;

    // contract naming
    const mToken = MagniToken__mKAIA;
    const collateral = MockstKAIA;
    const Cauldron = SimpleCauldron__stKAIA;
    const Adapter = STKAIAAdapter;

    // set zero interest rate for testing
    await Cauldron.changeInterestRate(0);

    // initial state check
    expect(await mToken.balanceOf(user)).to.be.eq(0);
    expect(await collateral.balanceOf(user)).to.be.eq(parseEther('10000000'));
    // stKAIA rate is approximately 0.8696 stKAIA per mKAIA initially (based on mKAIA/stKAIA = 0.869)
    expect(await Cauldron.exchangeRate()).to.be.eq(parseUnits('0.869565217391304347', 18));
    expect(await Cauldron.isSolvent(user)).to.be.eq(true);
    expect(await Cauldron.strategy()).to.be.eq(collateral);
    expect(await Cauldron.adapter()).to.be.eq(Adapter);

    // 1. create account
    {
      const tx = await AccountFactory.connect(user)['createAccount()']();
      expect(tx).to.emit(AccountFactory, 'AccountCreated').withArgs(
        user, // accountOwner
        anyValue, // account
      );
    }

    const Account = Account__factory.connect(await AccountFactory.accounts(user), user);

    // 2. deposit stKAIA worth of 1.0 mToken directly to adapter (no strategy)
    {
      const collateralAmount = BigIntMath.wmul(parseEther('1.0'), await Cauldron.exchangeRate());
      // Approximately 0.8696 stKAIA for 1.0 mToken (based on exchange rate)
      expect(collateralAmount).to.be.eq(parseUnits('0.869565217391304347', 18));

      await collateral.connect(user).approve(Account, MaxUint256);
      const tx = await Account.connect(user).deposit(Adapter, collateral, collateralAmount, Account);

      // stKAIA: user -> Account (Adapter holds tokens directly)
      await expect(tx).to.changeTokenBalance(collateral, user, -collateralAmount);
      await expect(tx).to.changeTokenBalance(collateral, Account, collateralAmount);

      // verify adapter state
      expect(await Adapter.sharesOf(Account)).to.be.eq(collateralAmount);
      expect(await Adapter.convertToAssets(await collateral.getAddress(), collateralAmount)).to.be.eq(collateralAmount); // 1:1 conversion
    }

    // 3. can borrow up to 0.98 mKAIA (98% of LTV, with 0.8696 stKAIA deposited)
    await withSnapshot(async () => {
      expect(await Cauldron.isSolvent(user)).to.be.eq(true);

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseEther('0.98000001'))).to.be.revertedWith('Cauldron: user insolvent');

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseEther('0.98000000'))).to.emit(Cauldron, 'LogBorrow');

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseEther('0.00000001'))).to.be.revertedWith('Cauldron: user insolvent');
    });

    // 4. borrow 0.5 mToken from cauldron
    {
      const tx = await Cauldron.connect(user).borrow(user, parseEther('0.5'));

      // mToken: minted to user
      await expect(tx).to.changeTokenBalance(mToken, user, parseEther('0.5'));

      // shares not changed (no strategy interaction)
      await expect(tx).to.changeTokenBalance(collateral, Account, parseEther('0'));

      // borrow state
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);

      expect(totalBorrow.base).to.be.eq(parseEther('0.5'));
      expect(totalBorrow.elastic).to.be.eq(parseEther('0.5'));
      expect(userBorrowPart).to.be.eq(parseEther('0.5'));
    }

    // 5. repay 0.1 mToken to cauldron
    {
      await mToken.connect(user).approve(Cauldron, MaxUint256);

      const tx = await Cauldron.connect(user).repay(user, parseEther('0.1'));

      // burn repayed mToken
      expect(await getTokenBalanceChange(tx, mToken, user)).to.closeTo(parseEther('-0.1'), parseEther('0.000001'));

      // borrow state
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);

      expect(totalBorrow.base).to.be.eq(parseEther('0.4'));
      expect(totalBorrow.elastic).to.be.eq(parseEther('0.4'));
      expect(userBorrowPart).to.be.eq(parseEther('0.4'));
    }

    // 6. increase exchange rate to 1.2 x initial rate (stKAIA/KAIA is changed from 1.15 to 0.95833333)
    {
      const exchangeRate = await Cauldron.exchangeRate();
      await MockstKAIA.setRatio(parseUnits('0.958333333333333333', 18));
      const tx = await Cauldron.updateExchangeRate();
      await expect(tx)
        .to.to.emit(Cauldron, 'LogExchangeRate')
        .withArgs((exchangeRate * 120n) / 100n + 1n); // +1 to adjust for rounding
    }

    // 7. can borrow up to 0.4166666667 mToken (remaining: 0.98/1.2 - 0.4 = 0.4166666667 mToken)
    await withSnapshot(async () => {
      expect(await Cauldron.isSolvent(user)).to.be.eq(true);

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseEther('0.416666666666666667'))).to.be.revertedWith('Cauldron: user insolvent');

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseEther('0.416666666666666666'))).to.emit(Cauldron, 'LogBorrow');
    });

    // 8. borrow 0.1 mToken more
    {
      const tx = await Cauldron.connect(user).borrow(user, parseEther('0.1'));

      // mToken: minted to user
      await expect(tx).to.changeTokenBalance(mToken, user, parseEther('0.1'));

      // collateral not updated
      await expect(tx).to.changeTokenBalance(collateral, Account, parseEther('0'));
      await expect(tx).to.changeTokenBalance(collateral, user, parseEther('0'));
      await expect(tx).to.changeTokenBalance(collateral, Cauldron, parseEther('0'));

      // borrow state
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);

      expect(totalBorrow.base).to.be.eq(parseEther('0.5'));
      expect(totalBorrow.elastic).to.be.eq(parseEther('0.5'));
      expect(userBorrowPart).to.be.eq(parseEther('0.5'));
    }

    // 9. increase exchange rate to 2.0 x initial rate (stKAIA/KAIA is changed from 1.15 to 0.575)
    {
      const exchangeRate = await Cauldron.exchangeRate();
      await MockstKAIA.setRatio(parseUnits('0.575', 18));
      const tx = await Cauldron.updateExchangeRate();
      await expect(tx)
        .to.to.emit(Cauldron, 'LogExchangeRate')
        .withArgs((exchangeRate * 200n) / 120n);
    }

    // 10. the borrowing is under liquidation
    expect(await Cauldron.isSolvent(user)).to.be.eq(false);

    // 11. liquidate
    {
      const exchangeRate = await Cauldron.exchangeRate();
      expect(exchangeRate).to.be.closeTo(parseUnits('1.739130434782608695', 18), parseUnits('0.000001', 18)); // doubled from initial rate

      // setup liquidator mToken balance
      await setERC20Balance(
        await mToken.getAddress(),
        liquidator.address,
        parseEther('100'),
        `0x52c63247e1f47db19d5ce0460030c497f067ca4cebf71ba98eeadabe20bace00`,
      );
      expect(await mToken.balanceOf(liquidator.address)).to.be.eq(parseEther('100'));

      // approve mToken to Cauldron
      await mToken.connect(liquidator).approve(Cauldron, MaxUint256);

      const tx = await Cauldron.connect(liquidator).liquidate(
        [user],
        [
          parseEther('0.49751243'), // 0.5 / 1.005 = 0.49751244, -1 wei to adjust rounding errors
        ],
        liquidator,
        ZeroAddress,
        '0x',
      );
      // The contract returns a slightly adjusted collateralAmount due to precision
      const actualCollateralShare = parseUnits('0.869565203739130434', 18); // Actual value from contract (adjusted for stKAIA)
      await expect(tx).to.emit(Cauldron, 'LogLiquidation').withArgs(
        liquidator, // from
        user, // user
        liquidator, // to
        actualCollateralShare, // collateralShare (actual value from contract)
        parseEther('0.49751243'), // borrowAmount (-1 offset)
        parseEther('0.49751243'), // borrowPart (-1 offset)
      );

      // additional cost for `a percentual fee share to sSpell holders`
      // liquidation cost = borrow amount + borrow amount * (liq multiplier - 1) * distribition part
      //                  = 0.49751243    + 0.49751243    * (1.005 - 1)          * 0.1
      //                  = 0.49751243    + 0.00024875
      //                  = 0.49776118
      await expect(tx).to.changeTokenBalance(mToken, liquidator, parseEther('-0.497761186215'));
      await expect(tx).to.changeTokenBalance(collateral, liquidator, actualCollateralShare);
    }

    // 12. user is still insolvent
    expect(await Cauldron.isSolvent(user)).to.be.false;

    // 13. liquidator can repay the remaining borrow (actually, user have to do this)
    {
      const tx = await Cauldron.connect(liquidator).repay(user, parseEther('0.00248757'));
      await expect(tx).to.changeTokenBalance(mToken, liquidator, parseEther('-0.00248757'));
    }

    // 14. user is solvent now
    expect(await Cauldron.isSolvent(user)).to.be.true;
  });

  it('redeem test - stKAIA is transferred directly to user', async function () {
    const {
      contracts: { AccountFactory, MagniToken__mKAIA, MockstKAIA, SimpleCauldron__stKAIA, STKAIAAdapter, CallWhitelist },
      accounts: {
        users: [user],
      },
    } = context;

    // contract naming
    const mToken = MagniToken__mKAIA;
    const collateral = MockstKAIA;
    const Cauldron = SimpleCauldron__stKAIA;
    const Adapter = STKAIAAdapter;

    // 1. Create account
    {
      const tx = await AccountFactory.connect(user)['createAccount()']();
      expect(tx).to.emit(AccountFactory, 'AccountCreated');
    }

    const Account = Account__factory.connect(await AccountFactory.accounts(user), user);

    // 2. Deposit stKAIA for testing
    {
      const depositAmount = parseEther('10'); // 10 stKAIA

      // User already has stKAIA from initial setup
      const initialUserSTKAIA = await collateral.balanceOf(user);
      const initialAccountSTKAIA = await collateral.balanceOf(Account);
      expect(initialUserSTKAIA).to.be.gte(depositAmount);

      // Transfer stKAIA directly to Account
      await collateral.connect(user).transfer(Account, depositAmount);

      // Verify stKAIA was transferred to Account
      expect(await collateral.balanceOf(Account)).to.be.eq(initialAccountSTKAIA + depositAmount);
      expect(await collateral.balanceOf(user)).to.be.eq(initialUserSTKAIA - depositAmount);
    }

    // 3. Redeem stKAIA - should transfer directly to user's EOA
    {
      const redeemAmount = parseEther('5'); // Redeem 5 stKAIA

      // Initial balances
      const initialUserSTKAIA = await collateral.balanceOf(user);
      const initialAccountSTKAIA = await collateral.balanceOf(Account);

      // Redeem via STKAIAAdapter
      // The adapter transfers stKAIA directly to recipient without conversion
      const tx = await Account.connect(user).redeem(Adapter, await collateral.getAddress(), redeemAmount, user, Account);

      // Verify stKAIA was transferred from Account to user's EOA
      await expect(tx).to.changeTokenBalance(collateral, Account, -redeemAmount);
      await expect(tx).to.changeTokenBalance(collateral, user, redeemAmount);

      // User should now have stKAIA in their EOA
      expect(await collateral.balanceOf(user)).to.be.eq(initialUserSTKAIA + redeemAmount);

      // Account should have reduced stKAIA
      expect(await collateral.balanceOf(Account)).to.be.eq(initialAccountSTKAIA - redeemAmount);
    }

    // 4. Verify adapter shares tracking
    {
      const remainingShares = parseEther('5'); // Should have 5 stKAIA left in Account
      expect(await Adapter.sharesOf(Account)).to.be.eq(remainingShares);
    }
  });

  it('flash swap test', async function () {
    const {
      contracts: {
        // common
        AccountFactory,
        Registry,
        MagniToken__mKAIA,
        MockWETH,
        MockstKAIA,
        CallWhitelist,
        // price oracle
        MockPriceOracle__mBTC_USD,
        // cauldron
        SimpleCauldron__stKAIA,
        STKAIAAdapter,
      },
      accounts: {
        liquidator,
        users: [user],
      },
    } = context;

    // contract naming
    const mToken = MagniToken__mKAIA;
    const collateral = MockstKAIA;
    const Cauldron = SimpleCauldron__stKAIA;
    const Adapter = STKAIAAdapter;

    // initial state check
    expect(await mToken.balanceOf(user)).to.be.eq(0);
    expect(await collateral.balanceOf(user)).to.be.eq(parseEther('10000000'));
    // stKAIA rate is approximately 0.8696 stKAIA per mToken initially (based on mBTC/stKAIA = 0.869)
    expect(await Cauldron.exchangeRate()).to.be.eq(parseUnits('0.869565217391304347', 18));
    expect(await Cauldron.isSolvent(user)).to.be.eq(true);
    expect(await Cauldron.strategy()).to.be.eq(collateral);
    expect(await Cauldron.adapter()).to.be.eq(Adapter);

    // 1. Create account for user
    {
      const tx = await AccountFactory.connect(user)['createAccount()']();
      expect(tx).to.emit(AccountFactory, 'AccountCreated').withArgs(user, anyValue);
    }

    const Account = Account__factory.connect(await AccountFactory.accounts(user), user);
    await collateral.connect(user).approve(Account, MaxUint256);
    await mToken.connect(user).approve(Cauldron, MaxUint256);

    // 2. Prepare flash swap parameters
    const factory = UniswapV3Factory__factory.connect(getUniswapAddress('v3CoreFactory'), ethers.provider);
    const poolAddress = await factory.getPool(collateral, MagniToken__mKAIA, 3000);
    expect(poolAddress).to.not.eq(ZeroAddress);

    // Verify pool exists
    expect(poolAddress).to.not.eq(ZeroAddress);
    const pool = await ethers.getContractAt('IUniswapV3Pool', poolAddress);

    // Get current exchange rate (should be ~869,000 stKAIA per mToken initially)
    const exchangeRate = await Cauldron.exchangeRate();

    // Determine token ordering for Uniswap pool
    const collateralAddress = (await collateral.getAddress()).toLowerCase();
    const mbtcAddress = (await MagniToken__mKAIA.getAddress()).toLowerCase();
    const isMbtcToken1 = collateralAddress < mbtcAddress;
    const zeroForOne = !isMbtcToken1; // swap mToken for collateral

    // Get current pool price
    const slot0 = await pool.slot0();
    const currentSqrtPriceX96 = slot0[0];
    const sqrtPriceLimitX96 = zeroForOne ? 4295128739n + 1n : 1461446703485210103287273052203988822378723970342n - 1n;

    // Borrow stKAIA in worth of 1000 mKAIA from pool (~869.57 stKAIA)
    const collateralToBorrow = BigIntMath.wmul(parseEther('1000'), exchangeRate);

    // Initial deposit in worth of 2000 mToken to have safe collateral ratio after flash swap
    const collateralToInitialDeposit = collateralToBorrow * 2n;

    // Mint 2000 mKAIA to swap for collateral
    const mTokenToMint = parseEther('2000');

    const flashSwapParams: Omit<Account.UniswapV3FlashSwapCalldataParamsStruct, 'transferRemainder'> = {
      pool: poolAddress,
      zeroForOne,
      amountSpecified: -collateralToBorrow, // negative for exact output of stKAIA
      sqrtPriceLimitX96,
      cauldron: Cauldron,
      collateral,
      adapter: Adapter,
      mTokenAmount: mTokenToMint,
    };

    // 3.1 Test with transferRemainder = false (keep mToken in Account)
    await withSnapshot(async () => {
      // Check initial state
      const initialUserMbtc = await mToken.balanceOf(user);
      const initialAccountMbtc = await mToken.balanceOf(Account);
      const initialAdapterShares = await Adapter.sharesOf(Account);

      // Execute flash swap
      const tx = await Account.connect(user).uniswapV3FlashSwap(
        {
          ...flashSwapParams,
          transferRemainder: false,
        },
        collateralToInitialDeposit,
      );

      // Check results
      const finalUserMbtc = await mToken.balanceOf(user);
      const finalAccountMbtc = await mToken.balanceOf(Account);
      const finalAdapterShares = await Adapter.sharesOf(Account);

      // Verify collateral was deposited (stKAIA from flash swap)
      const collateralIncrease = finalAdapterShares - initialAdapterShares;
      expect(collateralIncrease).to.be.gt(collateralToBorrow + collateralToInitialDeposit);

      // Verify borrow state (initial borrow + flash swap mint)
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);
      const expectedTotalBorrow = mTokenToMint;
      expect(totalBorrow.base).to.be.eq(expectedTotalBorrow);
      expect(totalBorrow.elastic).to.be.eq(expectedTotalBorrow);
      expect(userBorrowPart).to.be.eq(expectedTotalBorrow);

      // Verify user is still solvent
      expect(await Cauldron.isSolvent(user)).to.be.eq(true);

      // Check collateral ratio (adjusted for new exchange rate)
      const collateralRatio = await getCollateralRatio(Cauldron, user);
      expect(collateralRatio).to.be.closeTo(parseUnits('50.0', 18), parseUnits('0.1', 18));
    });

    // 3.2. Test with transferRemainder = true (transfer remaining mToken to user)
    await withSnapshot(async () => {
      // Check initial state
      const initialUserMbtc = await mToken.balanceOf(user);
      const initialAccountMbtc = await mToken.balanceOf(Account);
      const initialAdapterShares = await Adapter.sharesOf(Account);

      // Execute flash swap
      const tx = await Account.connect(user).uniswapV3FlashSwap(
        {
          ...flashSwapParams,
          transferRemainder: true,
        },
        collateralToInitialDeposit,
      );

      // Check results
      const finalUserMbtc = await mToken.balanceOf(user);
      const finalAccountMbtc = await mToken.balanceOf(Account);
      const finalAdapterShares = await Adapter.sharesOf(Account);

      // Verify collateral was deposited (stKAIA from flash swap)
      const collateralIncrease = finalAdapterShares - initialAdapterShares;
      expect(collateralIncrease).to.be.closeTo(collateralToBorrow + collateralToInitialDeposit, parseEther('0.1'));

      // Verify user received some mToken (the remainder after paying swap fees)
      const userMbtcIncrease = finalUserMbtc - initialUserMbtc;
      expect(userMbtcIncrease).to.be.gt(0); // Should receive some mToken

      // Verify borrow state
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);
      const expectedTotalBorrow = mTokenToMint;
      expect(totalBorrow.base).to.be.eq(expectedTotalBorrow);
      expect(totalBorrow.elastic).to.be.eq(expectedTotalBorrow);
      expect(userBorrowPart).to.be.eq(expectedTotalBorrow);

      // Verify user is still solvent
      expect(await Cauldron.isSolvent(user)).to.be.eq(true);

      // Check collateral ratio (adjusted for new exchange rate)
      const collateralRatio = await getCollateralRatio(Cauldron, user);
      expect(collateralRatio).to.be.closeTo(parseUnits('66.67', 18), parseUnits('0.1', 18));
    });
  });

  it('deposit() test', async function () {
    const {
      contracts: { AccountFactory, STKAIAAdapter, MockstKAIA, MockWETH, CallWhitelist },
      accounts: {
        users: [user],
      },
    } = context;

    // 1. Create account for user
    {
      const tx = await AccountFactory.connect(user)['createAccount()']();
      expect(tx).to.emit(AccountFactory, 'AccountCreated').withArgs(user, anyValue);
    }

    const Account = Account__factory.connect(await AccountFactory.accounts(user), user);
    await MockstKAIA.connect(user).approve(Account, MaxUint256);
    await MockWETH.connect(user).approve(Account, MaxUint256);

    // 2. Deposit stKAIA
    {
      expect(await MockstKAIA.balanceOf(user)).to.be.gt(parseUnits('1', 18));
      await MockstKAIA.connect(user).approve(Account, MaxUint256);
      const tx = await Account.connect(user).deposit(STKAIAAdapter, MockstKAIA, parseUnits('1', 18), Account);
      await expect(tx).to.changeTokenBalance(MockstKAIA, user, parseUnits('-1', 18));
      await expect(tx).to.changeTokenBalance(MockstKAIA, Account, parseUnits('1', 18));
    }
  });
});
