import hre, { ethers } from 'hardhat';

import { MaxUint256, ZeroAddress, parseEther, parseUnits } from 'ethers';

import { expect } from 'chai';

import { BigIntMath, parseBTC } from '@IHB1-Foundation/magni-common';
import { getUniswapAddress } from '@deploy/uniswap/deploy';
import { anyValue } from '@nomicfoundation/hardhat-chai-matchers/withArgs';
import { TestContextType, deploy__hardhat, loadTestContext__hardhat } from '@test/hardhat/deploy';
import { getCollateralRatio, setERC20Balance, skipIfNotNetwork, withSnapshot } from '@test/utils';
import { Account, Account__factory, UniswapV3Factory__factory } from '@typechain-types';

describe('SimpleCauldron (wstETH)', function () {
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
        MagniToken__mBTC,
        MockwstETH,
        // price oracle
        MockPriceOracle__mBTC_USD,

        // cauldron
        SimpleCauldron__wstETH,
        SimpleAdapter__wstETH,
      },
      accounts: {
        liquidator,
        users: [user],
      },
    } = context;

    // contract naming
    const mToken = MagniToken__mBTC;
    const collateral = MockwstETH;
    const Cauldron = SimpleCauldron__wstETH;
    const Adapter = SimpleAdapter__wstETH;

    // initial state check
    expect(await mToken.balanceOf(user)).to.be.eq(0);
    expect(await collateral.balanceOf(user)).to.be.gt(parseUnits('100', 18)); // wstETH uses 18 decimals
    // wstETH rate is approximately 49.5049... wstETH per mToken (based on initial oracle prices)
    expect(await Cauldron.exchangeRate()).to.be.closeTo(parseUnits('49.5049504950495049', 18 + 10), parseUnits('0.001', 18 + 10));
    expect(await Cauldron.isSolvent(user)).to.be.eq(true);
    expect(await Cauldron.strategy()).to.be.eq(collateral); // SimpleAdapter holds tokens directly

    // 1. create account
    {
      const tx = await AccountFactory.connect(user)['createAccount()']();
      expect(tx).to.emit(AccountFactory, 'AccountCreated').withArgs(
        user, // accountOwner
        anyValue, // account
      );
    }

    const Account = Account__factory.connect(await AccountFactory.accounts(user), user);

    // 2. deposit wstETH worth of 1.0 mToken directly to adapter (no strategy)
    {
      const collateralAmount = BigIntMath.wmul(parseBTC('1.0'), await Cauldron.exchangeRate());
      // Approximately 49.5049... wstETH for 1.0 mToken
      expect(collateralAmount).to.be.closeTo(parseEther('49.5049504950495049'), parseEther('0.001'));

      await collateral.connect(user).approve(Account, MaxUint256);
      const tx = await Account.connect(user).deposit(Adapter, collateral, collateralAmount, Account);

      // wstETH: user -> Account (SimpleAdapter holds tokens directly)
      await expect(tx).to.changeTokenBalance(collateral, user, -collateralAmount);
      await expect(tx).to.changeTokenBalance(collateral, Account, collateralAmount);

      // verify adapter state
      expect(await Adapter.sharesOf(Account)).to.be.eq(collateralAmount);
      expect(await Adapter.convertToAssets(collateral, collateralAmount)).to.be.eq(collateralAmount); // 1:1 conversion
    }

    // 3. can borrow up to 0.98 mToken - 1 wei (98% LTV with 100% COLLATERIZATION_RATE)
    await withSnapshot(async () => {
      expect(await Cauldron.isSolvent(user)).to.be.eq(true);

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.98000000'))).to.be.revertedWith('Cauldron: user insolvent');

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.97999999'))).to.emit(Cauldron, 'LogBorrow');

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.00000001'))).to.be.revertedWith('Cauldron: user insolvent');
    });

    // 4. borrow 0.5 mToken from cauldron
    {
      const tx = await Cauldron.connect(user).borrow(user, parseBTC('0.5'));

      // mToken: minted to user
      await expect(tx).to.changeTokenBalance(mToken, user, parseBTC('0.5'));

      // shares not changed (no strategy interaction)
      await expect(tx).to.changeTokenBalance(collateral, Account, parseEther('0'));

      // borrow state
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);

      expect(totalBorrow.base).to.be.eq(parseBTC('0.5'));
      expect(totalBorrow.elastic).to.be.eq(parseBTC('0.5'));
      expect(userBorrowPart).to.be.eq(parseBTC('0.5'));
    }

    // 5. repay 0.1 mToken to cauldron
    {
      await mToken.connect(user).approve(Cauldron, MaxUint256);
      const tx = await Cauldron.connect(user).repay(user, parseBTC('0.1'));

      // burn repayed mToken
      await expect(tx).to.changeTokenBalance(mToken, user, parseBTC('-0.1'));

      // borrow state
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);

      expect(totalBorrow.base).to.be.eq(parseBTC('0.4'));
      expect(totalBorrow.elastic).to.be.eq(parseBTC('0.4'));
      expect(userBorrowPart).to.be.eq(parseBTC('0.4'));
    }

    // 6. increase exchange rate to 1.2 x initial rate (60 wstETH per mToken)
    {
      const exchangeRate = await Cauldron.exchangeRate();
      await MockPriceOracle__mBTC_USD.set(parseUnits('120000', 18));
      const tx = await Cauldron.updateExchangeRate();
      await expect(tx)
        .to.to.emit(Cauldron, 'LogExchangeRate')
        .withArgs((exchangeRate * 120n) / 100n + 1n); // +1 to adjust for rounding
    }

    // 7. can borrow up to 0.816666 mToken (remaining: 0.816666 - 0.4 = 0.416666 mToken)
    await withSnapshot(async () => {
      expect(await Cauldron.isSolvent(user)).to.be.eq(true);

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.416667'))).to.be.revertedWith('Cauldron: user insolvent');

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.416666'))).to.emit(Cauldron, 'LogBorrow');
    });

    // 8. borrow 0.1 mToken more
    {
      const tx = await Cauldron.connect(user).borrow(user, parseBTC('0.1'));

      // mToken: minted to user
      await expect(tx).to.changeTokenBalance(mToken, user, parseBTC('0.1'));

      // collateral not updated
      await expect(tx).to.changeTokenBalance(collateral, Account, parseEther('0'));
      await expect(tx).to.changeTokenBalance(collateral, user, parseEther('0'));
      await expect(tx).to.changeTokenBalance(collateral, Cauldron, parseEther('0'));

      // borrow state
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);

      expect(totalBorrow.base).to.be.eq(parseBTC('0.5'));
      expect(totalBorrow.elastic).to.be.eq(parseBTC('0.5'));
      expect(userBorrowPart).to.be.eq(parseBTC('0.5'));
    }

    // 9. increase exchange rate to 2.0 x initial rate (100 wstETH per mToken)
    {
      const exchangeRate = await Cauldron.exchangeRate();
      await MockPriceOracle__mBTC_USD.set(parseUnits('200000', 18));
      const tx = await Cauldron.updateExchangeRate();
      await expect(tx)
        .to.to.emit(Cauldron, 'LogExchangeRate')
        .withArgs((exchangeRate * 200n) / 120n + 1n); // +1 to adjust for rounding
    }

    // 10. the borrowing is under liquidation
    expect(await Cauldron.isSolvent(user)).to.be.eq(false);

    // 11. liquidate
    {
      const exchangeRate = await Cauldron.exchangeRate();
      expect(exchangeRate).to.be.closeTo(parseUnits('99.0099', 18 + 10), parseUnits('0.01', 18 + 10)); // doubled from initial rate

      // setup liquidator mToken balance
      await setERC20Balance(
        await mToken.getAddress(),
        liquidator.address,
        parseBTC('100'),
        `0x52c63247e1f47db19d5ce0460030c497f067ca4cebf71ba98eeadabe20bace00`,
      );
      expect(await mToken.balanceOf(liquidator.address)).to.be.eq(parseBTC('100'));

      // approve mToken to Cauldron
      await mToken.connect(liquidator).approve(Cauldron, MaxUint256);

      const tx = await Cauldron.connect(liquidator).liquidate(
        [user],
        [
          parseBTC('0.49751243'), // 0.5 / 1.005 = 0.49751244, -1 wei to adjust rounding errors
        ],
        liquidator,
        ZeroAddress,
        '0x',
      );
      // The contract returns a slightly adjusted collateralAmount due to precision
      const actualCollateralShare = parseUnits('49.504949717821782178', 18); // Actual value from contract
      await expect(tx).to.emit(Cauldron, 'LogLiquidation').withArgs(
        liquidator, // from
        user, // user
        liquidator, // to
        actualCollateralShare, // collateralShare (actual value from contract)
        parseBTC('0.49751243'), // borrowAmount (-1 offset)
        parseBTC('0.49751243'), // borrowPart (-1 offset)
      );

      // additional cost for `a percentual fee share to sSpell holders`
      // liquidation cost = borrow amount + borrow amount * (liq multiplier - 1) * distribition part
      //                  = 0.49751243    + 0.49751243    * (1.005 - 1)          * 0.1
      //                  = 0.49751243    + 0.00024875
      //                  = 0.49776118
      await expect(tx).to.changeTokenBalance(mToken, liquidator, parseBTC('-0.49776118'));
      await expect(tx).to.changeTokenBalance(collateral, liquidator, actualCollateralShare);
    }

    // 12. user is still insolvent
    expect(await Cauldron.isSolvent(user)).to.be.false;

    // 13. liquidator can repay the remaining borrow (actually, user have to do this)
    {
      const tx = await Cauldron.connect(liquidator).repay(user, parseBTC('0.00248757'));
      await expect(tx).to.changeTokenBalance(mToken, liquidator, parseBTC('-0.00248757'));
    }

    // 14. user is solvent now
    expect(await Cauldron.isSolvent(user)).to.be.true;
  });

  it('flash swap test', async function () {
    const {
      contracts: {
        // common
        AccountFactory,
        Registry,
        MagniToken__mBTC,
        MockwstETH,
        // price oracle
        MockPriceOracle__mBTC_USD,
        // cauldron
        SimpleCauldron__wstETH,
        SimpleAdapter__wstETH,
      },
      accounts: {
        liquidator,
        users: [user],
      },
    } = context;

    // contract naming
    const mToken = MagniToken__mBTC;
    const collateral = MockwstETH;
    const Cauldron = SimpleCauldron__wstETH;
    const Adapter = SimpleAdapter__wstETH;

    // Verify initial clean state
    expect(await mToken.balanceOf(user)).to.be.eq(0);
    expect(await collateral.balanceOf(user)).to.be.gt(parseUnits('100', 18));
    expect(await Cauldron.userBorrowPart(user)).to.be.eq(0);
    expect(await Cauldron.isSolvent(user)).to.be.eq(true);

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
    const poolAddress = await factory.getPool(collateral, MagniToken__mBTC, 3000);
    expect(poolAddress).to.not.eq(ZeroAddress);

    const pool = await ethers.getContractAt('IUniswapV3Pool', poolAddress);
    const poolCollateralBalance = await collateral.balanceOf(poolAddress);
    const poolMbtcBalance = await mToken.balanceOf(poolAddress);
    // console.log(`Pool collateral balance: ${formatEther(poolCollateralBalance)} wstETH`);
    // console.log(`Pool mToken balance: ${foramtBTC(poolMbtcBalance)} mToken`);

    // Get current exchange rate (should be ~49.5 wstETH per mToken initially)
    const exchangeRate = await Cauldron.exchangeRate();
    // console.log(`Exchange rate: ${formatUnits(exchangeRate, 28)} wstETH per mToken`);

    // Determine token ordering for Uniswap pool
    const collateralAddress = (await collateral.getAddress()).toLowerCase();
    const mbtcAddress = (await MagniToken__mBTC.getAddress()).toLowerCase();
    const isMbtcToken1 = collateralAddress < mbtcAddress;
    const zeroForOne = !isMbtcToken1; // swap mToken for collateral

    // Get current pool price
    const slot0 = await pool.slot0();
    const currentSqrtPriceX96 = slot0[0];
    // console.log(`Current sqrt price: ${currentSqrtPriceX96}`);
    const sqrtPriceLimitX96 = zeroForOne ? 4295128739n + 1n : 1461446703485210103287273052203988822378723970342n - 1n;

    // Borrow wstETH in worth of 1.0 mToken from pool (49.5 wstETH)
    const collateralToBorrow = BigIntMath.wmul(parseBTC('1.0'), exchangeRate);
    // console.log(`Collateral to borrow: ${formatEther(collateralToBorrow)} wstETH (worth ~1.0 mToken)`);

    // Initial deposit in worth of 2.0 mToken to have safe collateral ratio after flash swap
    const collateralToInitialDeposit = collateralToBorrow * 2n;

    // Mint 2 mToken to swap for collateral
    const mbtcToMint = parseBTC('2');

    // expected collateral ratio calculation:
    //
    // - transferRemainder=false:
    //   - Final shares: 188.94 wstETH (initial deposit 99 + flash swap 49.5 + redeposit ~40.44)
    //   - Debt: 2 mToken
    //   - Collateral ratio: 52.4% = 2 mToken debt / (188.94 wstETH / 49.5 rate) = 2 / 3.817
    // - transferRemainder=true:
    //   - Final shares: 148.51 wstETH (initial deposit 99 + flash swap 49.5, no redeposit)
    //   - Debt: 2 mToken
    //   - User receives: 0.908 mToken
    //   - Collateral ratio: 66.67% = 2 mToken debt / (148.51 wstETH / 49.5 rate) = 2 / 3

    const flashSwapParams: Omit<Account.UniswapV3FlashSwapCalldataParamsStruct, 'transferRemainder'> = {
      pool: poolAddress,
      zeroForOne,
      amountSpecified: -collateralToBorrow, // negative for exact output of wstETH
      sqrtPriceLimitX96,
      cauldron: Cauldron,
      collateral: await collateral.getAddress(),
      adapter: Adapter,
      mTokenAmount: mbtcToMint,
    };

    // 3.1 Test with transferRemainder = false (keep mToken in Account)
    await withSnapshot(async () => {
      // console.log('\n=== Testing with transferRemainder = false ===');

      // Check initial state
      const initialUserMbtc = await mToken.balanceOf(user);
      const initialAccountMbtc = await mToken.balanceOf(Account);
      const initialAdapterShares = await Adapter.sharesOf(Account);

      // console.log(`Initial user mToken: ${foramtBTC(initialUserMbtc)}`);
      // console.log(`Initial account mToken: ${foramtBTC(initialAccountMbtc)}`);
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
      const finalUserMbtc = await mToken.balanceOf(user);
      const finalAccountMbtc = await mToken.balanceOf(Account);
      const finalAdapterShares = await Adapter.sharesOf(Account);

      // console.log(`Final user mToken: ${foramtBTC(finalUserMbtc)}`);
      // console.log(`Final account mToken: ${foramtBTC(finalAccountMbtc)}`);
      // console.log(`Final adapter shares: ${formatEther(finalAdapterShares)}`);

      // Verify collateral was deposited (1 wstETH from flash swap)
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
      expect(collateralRatio).to.be.closeTo(parseUnits('52.4', 18), parseUnits('0.1', 18));
    });

    // 3.2. Test with transferRemainder = true (transfer remaining mToken to user)
    await withSnapshot(async () => {
      // console.log('\n=== Testing with transferRemainder = true ===');

      // Check initial state
      const initialUserMbtc = await mToken.balanceOf(user);
      const initialAccountMbtc = await mToken.balanceOf(Account);
      const initialAdapterShares = await Adapter.sharesOf(Account);

      // console.log(`Initial user mToken: ${foramtBTC(initialUserMbtc)}`);
      // console.log(`Initial account mToken: ${foramtBTC(initialAccountMbtc)}`);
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
      const finalUserMbtc = await mToken.balanceOf(user);
      const finalAccountMbtc = await mToken.balanceOf(Account);
      const finalAdapterShares = await Adapter.sharesOf(Account);

      // console.log(`Final user mToken: ${foramtBTC(finalUserMbtc)}`);
      // console.log(`Final account mToken: ${foramtBTC(finalAccountMbtc)}`);
      // console.log(`Final adapter shares: ${formatEther(finalAdapterShares)}`);

      // Verify collateral was deposited (1 wstETH from flash swap)
      const collateralIncrease = finalAdapterShares - initialAdapterShares;
      expect(collateralIncrease).to.be.closeTo(collateralToBorrow + collateralToInitialDeposit, parseEther('0.1'));

      // Verify user received some mToken (the remainder after paying swap fees)
      const userMbtcIncrease = finalUserMbtc - initialUserMbtc;
      // console.log(`User received mToken: ${foramtBTC(userMbtcIncrease)}`);
      expect(userMbtcIncrease).to.be.gt(0); // Should receive some mToken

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
});
