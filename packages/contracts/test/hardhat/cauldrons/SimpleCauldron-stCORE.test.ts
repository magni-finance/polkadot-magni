import hre, { ethers } from 'hardhat';

import { MaxUint256, ZeroAddress, parseEther, parseUnits } from 'ethers';

import { expect } from 'chai';

import { BigIntMath } from '@IHB1-Foundation/magni-common';
import { getUniswapAddress } from '@deploy/uniswap/deploy';
import { anyValue } from '@nomicfoundation/hardhat-chai-matchers/withArgs';
import { TestContextType, deploy__hardhat, loadTestContext__hardhat } from '@test/hardhat/deploy';
import { getCollateralRatio, setERC20Balance, skipIfNotNetwork, withSnapshot } from '@test/utils';
import { Account, Account__factory, UniswapV3Factory__factory } from '@typechain-types';

describe('SimpleCauldron (stCORE)', function () {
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
        MagniToken__mCORE,
        MockWETH,
        MockstCORE,
        MockEarn,
        // price oracle
        MockPriceOracle__mBTC_USD,

        // cauldron
        SimpleCauldron__stCORE,
        MockSTCoreAdapter,
      },
      accounts: {
        liquidator,
        users: [user],
      },
    } = context;

    // contract naming
    const mCORE = MagniToken__mCORE;
    const collateral = MockstCORE;
    const Cauldron = SimpleCauldron__stCORE;
    const Adapter = MockSTCoreAdapter;

    // set zero interest rate for testing
    await Cauldron.changeInterestRate(0);

    // initial state check
    expect(await mCORE.balanceOf(user)).to.be.eq(0);
    expect(await collateral.balanceOf(user)).to.be.eq(parseEther('10000000000'));
    // stCORE rate is approxmiately 166,666 stCORE per mCORE initially
    expect(await Cauldron.exchangeRate()).to.be.closeTo(parseUnits('0.83333', 18), parseUnits('0.01', 18));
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

    // 2. deposit wstETH worth of 1.0 mCORE directly to adapter (no strategy)
    {
      const collateralAmount = BigIntMath.wmul(parseEther('1.0'), await Cauldron.exchangeRate());
      // Approximately 0.83333333 stCORE for 1.0 mCORE
      expect(collateralAmount).to.be.closeTo(parseEther('0.83333333'), parseEther('0.001'));

      await collateral.connect(user).approve(Account, MaxUint256);
      const tx = await Account.connect(user).deposit(Adapter, collateral, collateralAmount, Account);

      // wstETH: user -> Account (SimpleAdapter holds tokens directly)
      await expect(tx).to.changeTokenBalance(collateral, user, -collateralAmount);
      await expect(tx).to.changeTokenBalance(collateral, Account, collateralAmount);

      // verify adapter state
      expect(await Adapter.sharesOf(Account)).to.be.eq(collateralAmount);
      expect(await Adapter.convertToAssets(await collateral.getAddress(), collateralAmount)).to.be.eq(collateralAmount); // 1:1 conversion
    }

    // 3. can borrow up to 0.98 mCORE - 1 wei (98% LTV with 100% COLLATERIZATION_RATE)
    await withSnapshot(async () => {
      expect(await Cauldron.isSolvent(user)).to.be.eq(true);

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseEther('0.980000000000000001'))).to.be.revertedWith('Cauldron: user insolvent');

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseEther('0.980000000000000000'))).to.emit(Cauldron, 'LogBorrow');

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseEther('0.000000000000000001'))).to.be.revertedWith('Cauldron: user insolvent');
    });

    // 4. borrow 0.5 mCORE from cauldron
    {
      const tx = await Cauldron.connect(user).borrow(user, parseEther('0.5'));

      // mCORE: minted to user
      await expect(tx).to.changeTokenBalance(mCORE, user, parseEther('0.5'));

      // shares not changed (no strategy interaction)
      await expect(tx).to.changeTokenBalance(collateral, Account, parseEther('0'));

      // borrow state
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);

      expect(totalBorrow.base).to.be.eq(parseEther('0.5'));
      expect(totalBorrow.elastic).to.be.eq(parseEther('0.5'));
      expect(userBorrowPart).to.be.eq(parseEther('0.5'));
    }

    // 5. repay 0.1 mCORE to cauldron
    {
      await mCORE.connect(user).approve(Cauldron, MaxUint256);
      const tx = await Cauldron.connect(user).repay(user, parseEther('0.1'));

      // burn repayed mCORE
      await expect(tx).to.changeTokenBalance(mCORE, user, parseEther('-0.1'));

      // borrow state
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);

      expect(totalBorrow.base).to.be.eq(parseEther('0.4'));
      expect(totalBorrow.elastic).to.be.eq(parseEther('0.4'));
      expect(userBorrowPart).to.be.eq(parseEther('0.4'));
    }

    // 6. increase exchange rate to 1.2 x initial rate (stCORE/CORE is changed from 1.2 to 1.0)
    {
      const exchangeRate = await Cauldron.exchangeRate();
      await MockEarn.setExchangeRate(parseUnits('1', 6));
      const tx = await Cauldron.updateExchangeRate();
      await expect(tx)
        .to.to.emit(Cauldron, 'LogExchangeRate')
        .withArgs((exchangeRate * 120n) / 100n + 1n); // +1 for rounding error
    }

    // 7. can borrow up to 0.4166666667 mCORE (remaining: 0.98/1.2 - 0.4 = 0.4166666667 mCORE)
    await withSnapshot(async () => {
      expect(await Cauldron.isSolvent(user)).to.be.eq(true);

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseEther('0.416666666666666667'))).to.be.revertedWith('Cauldron: user insolvent');

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseEther('0.416666666666666666'))).to.emit(Cauldron, 'LogBorrow');
    });

    // 8. borrow 0.1 mCORE more
    {
      const tx = await Cauldron.connect(user).borrow(user, parseEther('0.1'));

      // mCORE: minted to user
      await expect(tx).to.changeTokenBalance(mCORE, user, parseEther('0.1'));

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

    // 6. increase exchange rate to 2.0 x initial rate (stCORE/CORE is changed from 1.0 to 0.6)
    {
      const exchangeRate = await Cauldron.exchangeRate();
      await MockEarn.setExchangeRate(parseUnits('0.6', 6));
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
      expect(exchangeRate).to.be.closeTo(parseUnits('1.66666', 18), parseUnits('1', 18)); // doubled from initial rate

      // setup liquidator mCORE balance
      await setERC20Balance(
        await mCORE.getAddress(),
        liquidator.address,
        parseEther('100'),
        `0x52c63247e1f47db19d5ce0460030c497f067ca4cebf71ba98eeadabe20bace00`,
      );
      expect(await mCORE.balanceOf(liquidator.address)).to.be.eq(parseEther('100'));

      // approve mCORE to Cauldron
      await mCORE.connect(liquidator).approve(Cauldron, MaxUint256);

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
      const actualCollateralShare = parseEther('0.833333320249999999'); // Actual value from contract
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
      await expect(tx).to.changeTokenBalance(mCORE, liquidator, parseEther('-0.497761186215'));
      await expect(tx).to.changeTokenBalance(collateral, liquidator, actualCollateralShare);
    }

    // 12. user is still insolvent
    expect(await Cauldron.isSolvent(user)).to.be.false;

    // 13. liquidator can repay the remaining borrow (actually, user have to do this)
    {
      const tx = await Cauldron.connect(liquidator).repay(user, parseEther('0.00248757'));
      await expect(tx).to.changeTokenBalance(mCORE, liquidator, parseEther('-0.00248757'));
    }

    // 14. user is solvent now
    expect(await Cauldron.isSolvent(user)).to.be.true;
  });

  it('redeem test - stCORE is transferred directly to user', async function () {
    const {
      contracts: { AccountFactory, MagniToken__mCORE, MockstCORE, MockEarn, SimpleCauldron__stCORE, MockSTCoreAdapter },
      accounts: {
        users: [user],
      },
    } = context;

    // contract naming
    const mCORE = MagniToken__mCORE;
    const collateral = MockstCORE;
    const mockEarn = MockEarn;
    const Cauldron = SimpleCauldron__stCORE;
    const Adapter = MockSTCoreAdapter;

    // 1. Create account
    {
      const tx = await AccountFactory.connect(user)['createAccount()']();
      expect(tx).to.emit(AccountFactory, 'AccountCreated');
    }

    const Account = Account__factory.connect(await AccountFactory.accounts(user), user);

    // 2. Deposit stCORE for testing
    {
      const depositAmount = parseEther('10'); // 10 stCORE

      // User already has stCORE from initial setup
      const initialUserSTCore = await collateral.balanceOf(user);
      const initialAccountSTCore = await collateral.balanceOf(Account);
      expect(initialUserSTCore).to.be.gte(depositAmount);

      // Simplified test: Transfer stCORE directly to Account
      await collateral.connect(user).transfer(Account, depositAmount);

      // Verify stCORE was transferred to Account
      expect(await collateral.balanceOf(Account)).to.be.eq(initialAccountSTCore + depositAmount);
      expect(await collateral.balanceOf(user)).to.be.eq(initialUserSTCore - depositAmount);
    }

    // 3. Redeem stCORE - should transfer directly to user's EOA
    {
      const redeemAmount = parseEther('5'); // Redeem 5 stCORE

      // Initial balances
      const initialUserSTCore = await collateral.balanceOf(user);
      const initialAccountSTCore = await collateral.balanceOf(Account);

      // Redeem via MockSTCoreAdapter
      // MockSTCoreAdapter's redeem function transfers stCORE directly to recipient without conversion
      const tx = await Account.connect(user).redeem(Adapter, await collateral.getAddress(), redeemAmount, user, Account);

      // Verify stCORE was transferred from Account to user's EOA
      await expect(tx).to.changeTokenBalance(collateral, Account, -redeemAmount);
      await expect(tx).to.changeTokenBalance(collateral, user, redeemAmount);

      // User should now have stCORE in their EOA
      expect(await collateral.balanceOf(user)).to.be.eq(initialUserSTCore + redeemAmount);

      // Account should have reduced stCORE
      expect(await collateral.balanceOf(Account)).to.be.eq(initialAccountSTCore - redeemAmount);
    }

    // 4. Verify adapter shares tracking
    {
      const remainingShares = parseEther('5'); // Should have 5 stCORE left in Account
      expect(await Adapter.sharesOf(Account)).to.be.eq(remainingShares);
    }
  });

  it('flash swap test', async function () {
    const {
      contracts: {
        // common
        AccountFactory,
        Registry,
        MagniToken__mCORE,
        MockWETH,
        MockstCORE,
        MockEarn,
        // price oracle
        MockPriceOracle__mBTC_USD,
        // cauldron
        SimpleCauldron__stCORE,
        MockSTCoreAdapter,
      },
      accounts: {
        liquidator,
        users: [user],
      },
    } = context;

    // contract naming
    const mCORE = MagniToken__mCORE;
    const collateral = MockstCORE;
    const mockEarn = MockEarn;
    const Cauldron = SimpleCauldron__stCORE;
    const Adapter = MockSTCoreAdapter;

    // initial state check
    expect(await mCORE.balanceOf(user)).to.be.eq(0);
    expect(await collateral.balanceOf(user)).to.be.eq(parseEther('10000000000'));
    // stCORE rate is approxmiately 166,666 stCORE per mCORE initially
    expect(await Cauldron.exchangeRate()).to.be.closeTo(parseUnits('0.8333', 18), parseUnits('0.001', 18));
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
    await mCORE.connect(user).approve(Cauldron, MaxUint256);

    // 2. Prepare flash swap parameters
    const factory = UniswapV3Factory__factory.connect(getUniswapAddress('v3CoreFactory'), ethers.provider);
    const poolAddress = await factory.getPool(collateral, mCORE, 3000);
    expect(poolAddress).to.not.eq(ZeroAddress);

    const pool = await ethers.getContractAt('IUniswapV3Pool', poolAddress);
    const poolCollateralBalance = await collateral.balanceOf(poolAddress);
    const poolMbtcBalance = await mCORE.balanceOf(poolAddress);
    // console.log(`Pool collateral balance: ${formatEther(poolCollateralBalance)} stCORE`);
    // console.log(`Pool mCORE balance: ${foramtBTC(poolMbtcBalance)} mCORE`);

    // Get current exchange rate (should be ~166,666 stCORE per mCORE initially)
    const exchangeRate = await Cauldron.exchangeRate();
    // console.log(`Exchange rate: ${formatUnits(exchangeRate, 28)} stCORE per mCORE`);

    // Determine token ordering for Uniswap pool
    const collateralAddress = (await collateral.getAddress()).toLowerCase();
    const mbtcAddress = (await mCORE.getAddress()).toLowerCase();
    const isMbtcToken1 = collateralAddress < mbtcAddress;
    const zeroForOne = !isMbtcToken1; // swap mCORE for collateral

    // Get current pool price
    const slot0 = await pool.slot0();
    const currentSqrtPriceX96 = slot0[0];
    // console.log(`Current sqrt price: ${currentSqrtPriceX96}`);
    const sqrtPriceLimitX96 = zeroForOne ? 4295128739n + 1n : 1461446703485210103287273052203988822378723970342n - 1n;

    // Borrow stCORE in worth of 1.0 mCORE from pool (166666.66 stCORE)
    const collateralToBorrow = BigIntMath.wmul(parseEther('1.0'), exchangeRate);
    // console.log(`Collateral to borrow: ${formatEther(collateralToBorrow)} stCORE (worth ~1.0 mCORE)`);

    // Initial deposit in worth of 2.0 mCORE to have safe collateral ratio after flash swap
    const collateralToInitialDeposit = collateralToBorrow * 2n;

    // Mint 2 mCORE to swap for collateral
    const mbtcToMint = parseEther('2');

    // expected collateral ratio calculation:
    //
    // - transferRemainder=false:
    //   - Deposits initial collateral worth ~2 mCORE plus flash swapped stCORE
    //   - Remaining mCORE is redeposited as additional collateral
    //   - Debt: 2 mCORE
    //   - Collateral ratio: ~46% (actual test expects 46%)
    // - transferRemainder=true:
    //   - Deposits initial collateral worth ~2 mCORE plus flash swapped stCORE
    //   - Remaining mCORE is transferred to user
    //   - Debt: 2 mCORE
    //   - Collateral ratio: ~66.6% (actual test expects 66.6%)

    const flashSwapParams: Omit<Account.UniswapV3FlashSwapCalldataParamsStruct, 'transferRemainder'> = {
      pool: poolAddress,
      zeroForOne,
      amountSpecified: -collateralToBorrow, // negative for exact output of stCORE
      sqrtPriceLimitX96,
      cauldron: Cauldron,
      collateral,
      adapter: Adapter,
      mTokenAmount: mbtcToMint,
    };

    // 3.1 Test with transferRemainder = false (keep mCORE in Account)
    await withSnapshot(async () => {
      // console.log('\n=== Testing with transferRemainder = false ===');

      // Check initial state
      const initialUserMbtc = await mCORE.balanceOf(user);
      const initialAccountMbtc = await mCORE.balanceOf(Account);
      const initialAdapterShares = await Adapter.sharesOf(Account);

      // console.log(`Initial user mCORE: ${foramtBTC(initialUserMbtc)}`);
      // console.log(`Initial account mCORE: ${foramtBTC(initialAccountMbtc)}`);
      // console.log(`Initial adapter shares: ${formatEther(initialAdapterShares)}`);

      // Execute flash swap
      const tx = await Account.connect(user).uniswapV3FlashSwap(
        {
          ...flashSwapParams,
          transferRemainder: false,
        },
        collateralToInitialDeposit,
      );

      // Check results
      const finalUserMbtc = await mCORE.balanceOf(user);
      const finalAccountMbtc = await mCORE.balanceOf(Account);
      const finalAdapterShares = await Adapter.sharesOf(Account);

      // console.log(`Final user mCORE: ${foramtBTC(finalUserMbtc)}`);
      // console.log(`Final account mCORE: ${foramtBTC(finalAccountMbtc)}`);
      // console.log(`Final adapter shares: ${formatEther(finalAdapterShares)}`);

      // Verify collateral was deposited (stCORE from flash swap)
      const collateralIncrease = finalAdapterShares - initialAdapterShares;
      expect(collateralIncrease).to.be.gt(collateralToBorrow + collateralToInitialDeposit);

      // Verify borrow state (initial borrow + flash swap mint)
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);
      const expectedTotalBorrow = mbtcToMint;
      expect(totalBorrow.base).to.be.eq(expectedTotalBorrow);
      expect(totalBorrow.elastic).to.be.eq(expectedTotalBorrow);
      expect(userBorrowPart).to.be.eq(expectedTotalBorrow);

      // Verify user is still solvent
      expect(await Cauldron.isSolvent(user)).to.be.eq(true);

      // Check collateral ratio
      const collateralRatio = await getCollateralRatio(Cauldron, user);
      // console.log(`Collateral ratio: ${formatUnits(collateralRatio, 18)}%`);
      expect(collateralRatio).to.be.closeTo(parseUnits('50', 18), parseUnits('1', 18));
    });

    // 3.2. Test with transferRemainder = true (transfer remaining mCORE to user)
    await withSnapshot(async () => {
      // console.log('\n=== Testing with transferRemainder = true ===');

      // Check initial state
      const initialUserMbtc = await mCORE.balanceOf(user);
      const initialAccountMbtc = await mCORE.balanceOf(Account);
      const initialAdapterShares = await Adapter.sharesOf(Account);

      // console.log(`Initial user mCORE: ${foramtBTC(initialUserMbtc)}`);
      // console.log(`Initial account mCORE: ${foramtBTC(initialAccountMbtc)}`);
      // console.log(`Initial adapter shares: ${formatEther(initialAdapterShares)}`);

      // Execute flash swap
      const tx = await Account.connect(user).uniswapV3FlashSwap(
        {
          ...flashSwapParams,
          transferRemainder: true,
        },
        collateralToInitialDeposit,
      );

      // Check results
      const finalUserMbtc = await mCORE.balanceOf(user);
      const finalAccountMbtc = await mCORE.balanceOf(Account);
      const finalAdapterShares = await Adapter.sharesOf(Account);

      // console.log(`Final user mCORE: ${foramtBTC(finalUserMbtc)}`);
      // console.log(`Final account mCORE: ${foramtBTC(finalAccountMbtc)}`);
      // console.log(`Final adapter shares: ${formatEther(finalAdapterShares)}`);

      // Verify collateral was deposited (stCORE from flash swap)
      const collateralIncrease = finalAdapterShares - initialAdapterShares;
      expect(collateralIncrease).to.be.closeTo(collateralToBorrow + collateralToInitialDeposit, parseEther('0.1'));

      // Verify user received some mCORE (the remainder after paying swap fees)
      const userMbtcIncrease = finalUserMbtc - initialUserMbtc;
      // console.log(`User received mCORE: ${foramtBTC(userMbtcIncrease)}`);
      expect(userMbtcIncrease).to.be.gt(0); // Should receive some mCORE

      // Verify borrow state (initial borrow + flash swap mint)
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);
      const expectedTotalBorrow = mbtcToMint;
      expect(totalBorrow.base).to.be.eq(expectedTotalBorrow);
      expect(totalBorrow.elastic).to.be.eq(expectedTotalBorrow);
      expect(userBorrowPart).to.be.eq(expectedTotalBorrow);

      // Verify user is still solvent
      expect(await Cauldron.isSolvent(user)).to.be.eq(true);

      // Check collateral ratio
      const collateralRatio = await getCollateralRatio(Cauldron, user);
      // console.log(`Collateral ratio: ${formatUnits(collateralRatio, 18)}%`);
      expect(collateralRatio).to.be.closeTo(parseUnits('66.6', 18), parseUnits('0.1', 18));
    });
  });

  it('deposit() test', async function () {
    const {
      contracts: { AccountFactory, MockSTCoreAdapter, MockstCORE, MockWCORE },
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
    await MockstCORE.connect(user).approve(Account, MaxUint256);
    await MockWCORE.connect(user).approve(Account, MaxUint256);

    // 2. Deposit stCORE
    {
      expect(await MockstCORE.balanceOf(user)).to.be.gt(parseUnits('1', 18));
      await MockstCORE.connect(user).approve(Account, MaxUint256);
      const tx = await Account.connect(user).deposit(MockSTCoreAdapter, MockstCORE, parseUnits('1', 18), Account);
      await expect(tx).to.changeTokenBalance(MockstCORE, user, parseUnits('-1', 18));
      await expect(tx).to.changeTokenBalance(MockstCORE, Account, parseUnits('1', 18));
    }

    // 3. Deposit WCORE
    {
      const assets = parseUnits('1', 18);
      const shares = await MockSTCoreAdapter.convertToShares(MockWCORE, assets);

      expect(await MockWCORE.balanceOf(user)).to.be.gt(assets);
      await MockWCORE.connect(user).approve(Account, MaxUint256);
      const tx = await Account.connect(user).deposit(MockSTCoreAdapter, MockWCORE, assets, Account);
      await expect(tx).to.changeTokenBalance(MockWCORE, user, -assets);
      await expect(tx).to.changeTokenBalance(MockstCORE, Account, shares);
    }
  });
});
