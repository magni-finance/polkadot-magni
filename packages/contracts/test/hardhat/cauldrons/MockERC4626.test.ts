import hre, { ethers } from 'hardhat';

import { MaxUint256, ZeroAddress, formatUnits, getBigInt, parseUnits } from 'ethers';

import { expect } from 'chai';

import { parseBTC } from '@IHB1-Foundation/magni-common';
import { getUniswapAddress } from '@deploy/uniswap/deploy';
import { anyValue } from '@nomicfoundation/hardhat-chai-matchers/withArgs';
import { TestContextType, deploy__hardhat, loadTestContext__hardhat } from '@test/hardhat/deploy';
import { getCollateralRatio, getShareBalanceChange, setERC20Balance, skipIfNotNetwork, withSnapshot } from '@test/utils';
import { Account, Account__factory, UniswapV3Factory__factory } from '@typechain-types';

describe('MockERC4626', function () {
  let context: TestContextType;

  beforeEach('deploy contracts', async function () {
    skipIfNotNetwork.call(this, 'hardhat');

    const deployed = await deploy__hardhat({ disableLog: true, disableTracer: true });
    if (!deployed) this.skip();
    context = await loadTestContext__hardhat();
  });

  it('MockERC4626 - simple test', async function () {
    const {
      contracts: {
        // common
        AccountFactory,
        Registry,
        MagniToken__mBTC,
        MockBTC,
        // price oracle
        MockPriceOracle__mBTC_USD,
        // cauldron
        ERC4626Cauldron__BTC,
        MockERC4626Strategy__BTC,
        ERC4626Adapter__BTC,
      },
      accounts: {
        liquidator,
        users: [user],
      },
    } = context;

    // contract naming
    const mBTC = MagniToken__mBTC;
    const collateral = MockBTC;
    const Cauldron = ERC4626Cauldron__BTC;
    const Strategy = MockERC4626Strategy__BTC;
    const Adapter = ERC4626Adapter__BTC;

    // initial state check
    expect(await mBTC.balanceOf(user)).to.be.eq(0);
    expect(await collateral.balanceOf(user)).to.be.gt(parseBTC('10'));
    expect(await Cauldron.exchangeRate()).to.be.eq(parseUnits('1', 18));
    expect(await Cauldron.isSolvent(user)).to.be.eq(true);

    // 1. create account
    {
      const tx = await AccountFactory.connect(user)['createAccount()']();
      expect(tx).to.emit(AccountFactory, 'AccountCreated').withArgs(
        user, // accountOwner
        anyValue, // account
      );
    }

    const Account = Account__factory.connect(await AccountFactory.accounts(user), user);
    hre.tracer.nameTags[await Account.getAddress()] = `LendingAccount(${user.address})`;

    // 2. deposit 1.0 BTC to strategy
    {
      await collateral.connect(user).approve(Account, MaxUint256);
      const tx = await Account.connect(user).deposit(Adapter, await collateral.getAddress(), parseBTC('1'), Account);

      // BTC: user -> strategy
      await expect(tx).to.changeTokenBalance(collateral, user, parseBTC('-1'));
      await expect(tx).to.changeTokenBalance(collateral, Strategy, parseBTC('1'));

      // share: minted to user
      await expect(tx).to.changeTokenBalance(Strategy, Account, parseBTC('1'));
    }

    // 3. can borrow up to 0.98 mBTC
    await withSnapshot(async () => {
      expect(await Cauldron.isSolvent(user)).to.be.eq(true);

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.98001'))).to.be.revertedWith('Cauldron: user insolvent');

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.98'))).to.emit(Cauldron, 'LogBorrow');
    });

    // 3.1 can Borrow 1.96 mBTC with uniswap v3 flash swap
    //     1. borrow 1.0 BTC from pool
    //     2. mint 1.96 mBTC from cauldron
    //     3. repay 1.01314045 mBTC to pool (including fees)
    await withSnapshot(async () => {
      const factory = UniswapV3Factory__factory.connect(getUniswapAddress('v3CoreFactory'), ethers.provider);
      const poolAddress = await factory.getPool(collateral, mBTC, 3000);
      expect(poolAddress).to.not.eq(ZeroAddress);

      const pool = await ethers.getContractAt('IUniswapV3Pool', poolAddress);
      const logPoolPrice = async () => {
        const slot0 = await pool.slot0();
        const colBalance = await collateral.balanceOf(poolAddress);
        const mbtcBalance = await mBTC.balanceOf(poolAddress);
        const colDecimals = await collateral.decimals();
        const mbtcDecimals = await mBTC.decimals();
        const colSymbol = await collateral.symbol();
        const mbtcSymbol = await mBTC.symbol();
        console.log(`pool balances: ${formatUnits(colBalance, colDecimals)} ${colSymbol} / ${formatUnits(mbtcBalance, mbtcDecimals)} ${mbtcSymbol} `);

        console.log(
          `pool sqrtPriceX96: ${slot0.sqrtPriceX96.toString()}, price: ${formatUnits((getBigInt(slot0.sqrtPriceX96) ** 2n * 1_000_000_000_000_000_000n) / 2n ** 192n, 18)} BTC/mBTC`,
        );
      };

      const borrowAmount = parseBTC('1'); // 1.0 BTC as collateral
      const mintAmount = parseBTC('1.96'); // 1.96 mBTC to mint

      const isMbtcToken1 = (await collateral.getAddress()).toLowerCase() < (await mBTC.getAddress()).toLowerCase();

      // direction: swap mBTC for collateral
      const zeroForOne = !isMbtcToken1;

      const collateralRatioBefore = await getCollateralRatio(Cauldron, user);
      expect(collateralRatioBefore).to.be.eq(0);

      const flashSwapParams: Omit<Account.UniswapV3FlashSwapCalldataParamsStruct, 'transferRemainder'> = {
        pool: poolAddress, // _pool,
        zeroForOne, // _zeroForOne, // direction: swap mBTC for collateral
        amountSpecified: -borrowAmount, // _amountSpecified, // exact output amount of collateral.
        sqrtPriceLimitX96: zeroForOne ? 4295128739n + 1n : 1461446703485210103287273052203988822378723970342n - 1n, // _sqrtPriceLimitX96,
        cauldron: Cauldron, // _cauldron,
        collateral: await collateral.getAddress(), // _collateral,
        adapter: Adapter, // _adapter
        mTokenAmount: mintAmount, // _mbtcAmount
      };

      // 3.1.1 use transferRemainder=false
      await withSnapshot(async () => {
        await logPoolPrice();
        const staticCallResult = await Account.connect(user).uniswapV3FlashSwap.staticCall(
          {
            ...flashSwapParams,
            transferRemainder: false, // redeposit remaining mBTC to reduce collateral ratio
          },
          0n,
        );

        const [amountCol, amountMbtc] = isMbtcToken1
          ? [staticCallResult.amount0, staticCallResult.amount1]
          : [staticCallResult.amount1, staticCallResult.amount0];

        expect(amountCol).to.be.eq(parseBTC('-1.91666602')); // pool loss
        expect(amountMbtc).to.be.eq(parseBTC('1.96')); // pool gain

        const tx = await Account.connect(user).uniswapV3FlashSwap(
          {
            ...flashSwapParams,
            transferRemainder: false, // redeposit remaining mBTC to reduce collateral ratio
          },
          0n,
        );

        // await (await getTokenNetChange(tx)).inspect();
        await logPoolPrice();

        const collateralRatioAfter = await getCollateralRatio(Cauldron, user);

        // collat ratio reduced from 98% to ~67.2%
        expect(collateralRatioAfter).to.be.eq(parseUnits('67.200014899203303366', 18));

        // EOA or Account balance of mBTC doesn't change
        await expect(tx).to.changeTokenBalance(mBTC, user, 0); // No net mBTC change
        await expect(tx).to.changeTokenBalance(mBTC, Account, 0); // No net mBTC change

        // EOA or Account balance of collateral doesn't change
        await expect(tx).to.changeTokenBalance(collateral, user, 0); // No net mBTC change
        await expect(tx).to.changeTokenBalance(collateral, Account, 0); // No net mBTC change

        // Strategy share balance change check - Account should receive 1.91666602 BTC worth of collateral
        expect(await getShareBalanceChange(tx, Adapter, Account)).to.be.eq(parseBTC('1.91666602'));

        // Borrow state check - flash swap borrowed 1.96 mBTC
        const totalBorrow = await Cauldron.totalBorrow();
        const userBorrowPart = await Cauldron.userBorrowPart(user);
        expect(totalBorrow.base).to.be.eq(parseBTC('1.96')); // 1.96 mBTC borrowed
        expect(totalBorrow.elastic).to.be.eq(parseBTC('1.96')); // 1.96 mBTC borrowed
        expect(userBorrowPart).to.be.eq(parseBTC('1.96')); // 1.96 mBTC user borrow part

        // Verify user solvency after flash swap
        expect(await Cauldron.isSolvent(user)).to.be.eq(true);
      });

      // 3.1.2 use transferRemainder=true
      await withSnapshot(async () => {
        const staticCallResult = await Account.connect(user).uniswapV3FlashSwap.staticCall(
          {
            ...flashSwapParams,
            transferRemainder: true, // redeposit remaining mBTC to reduce collateral ratio
          },
          0n,
        );

        const [amountCol, amountMbtc] = isMbtcToken1
          ? [staticCallResult.amount0, staticCallResult.amount1]
          : [staticCallResult.amount1, staticCallResult.amount0];

        expect(amountCol).to.be.eq(parseBTC('-1.0')); // pool loss
        expect(amountMbtc).to.be.eq(parseBTC('1.01314045')); // pool gain

        const tx = await Account.connect(user).uniswapV3FlashSwap(
          {
            ...flashSwapParams,
            transferRemainder: true, // _transferRemainder
          },
          0n,
        );

        // await (await getTokenNetChange(tx)).inspect();
        // await logPoolPrice();

        const collateralRatioAfter = await getCollateralRatio(Cauldron, user);

        // collat ratio is 98% because of no redeposit
        expect(collateralRatioAfter).to.be.eq(parseUnits('98', 18));

        // EOA or Account balance of mBTC doesn't change
        await expect(tx).to.changeTokenBalance(mBTC, user, parseBTC('0.94685955')); // Receives remaining mbtc
        await expect(tx).to.changeTokenBalance(mBTC, Account, 0); // No net mBTC change

        // EOA or Account balance of collateral doesn't change
        await expect(tx).to.changeTokenBalance(collateral, user, 0); // No net mBTC change
        await expect(tx).to.changeTokenBalance(collateral, Account, 0); // No net mBTC change

        // Strategy share balance change check - Account should receive 1 BTC worth of collateral
        expect(await getShareBalanceChange(tx, Adapter, Account)).to.be.eq(parseBTC('1.0'));

        // Borrow state check - flash swap borrowed 1.96 mBTC
        const totalBorrow = await Cauldron.totalBorrow();
        const userBorrowPart = await Cauldron.userBorrowPart(user);
        expect(totalBorrow.base).to.be.eq(parseBTC('1.96')); // 1.96 mBTC borrowed
        expect(totalBorrow.elastic).to.be.eq(parseBTC('1.96')); // 1.96 mBTC borrowed
        expect(userBorrowPart).to.be.eq(parseBTC('1.96')); // 1.96 mBTC user borrow part

        // Verify user solvency after flash swap
        expect(await Cauldron.isSolvent(user)).to.be.eq(true);
      });
    });

    // 4.1 can borrow 0.5 mBTC from cauldron via Account
    await withSnapshot(async () => {
      const borrowCallData = Cauldron.interface.encodeFunctionData('borrow', [user.address, parseBTC('0.5')]);
      const tx = await Account.connect(user).execute(Cauldron, 0, borrowCallData);

      // mbtc: mimted to user
      await expect(tx).to.changeTokenBalance(mBTC, user, parseBTC('0.5'));

      // share not updated
      await expect(tx).to.changeTokenBalance(Strategy, Account, parseBTC('0'));
      await expect(tx).to.changeTokenBalance(Strategy, user, parseBTC('0'));
      await expect(tx).to.changeTokenBalance(Strategy, Cauldron, parseBTC('0'));

      // borrow state
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);

      expect(totalBorrow.base).to.be.eq(parseBTC('0.5'));
      expect(totalBorrow.elastic).to.be.eq(parseBTC('0.5'));
      expect(userBorrowPart).to.be.eq(parseBTC('0.5'));
    });

    // 4.2 borrow 0.5 mBTC from cauldron
    {
      const tx = await Cauldron.connect(user).borrow(user, parseBTC('0.5'));

      // mbtc: mimted to user
      await expect(tx).to.changeTokenBalance(mBTC, user, parseBTC('0.5'));

      // share not updated
      await expect(tx).to.changeTokenBalance(Strategy, Account, parseBTC('0'));
      await expect(tx).to.changeTokenBalance(Strategy, user, parseBTC('0'));
      await expect(tx).to.changeTokenBalance(Strategy, Cauldron, parseBTC('0'));

      // borrow state
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);

      expect(totalBorrow.base).to.be.eq(parseBTC('0.5'));
      expect(totalBorrow.elastic).to.be.eq(parseBTC('0.5'));
      expect(userBorrowPart).to.be.eq(parseBTC('0.5'));
    }

    // 5. repay 0.1 mBTC to cauldron
    {
      await mBTC.connect(user).approve(Cauldron, MaxUint256);
      const tx = await Cauldron.connect(user).repay(user, parseBTC('0.1'));

      // burn repayed mBTC
      await expect(tx).to.changeTokenBalance(mBTC, user, parseBTC('-0.1'));

      // borrow state
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);

      expect(totalBorrow.base).to.be.eq(parseBTC('0.4'));
      expect(totalBorrow.elastic).to.be.eq(parseBTC('0.4'));
      expect(userBorrowPart).to.be.eq(parseBTC('0.4'));
    }

    // 6. update exchange rate: 1.0 -> 1.2 (1 mBTC = 1.2 BTC)
    {
      await MockPriceOracle__mBTC_USD.set(parseUnits('120000', 18));
      const tx = await Cauldron.updateExchangeRate();
      await expect(tx).to.to.emit(Cauldron, 'LogExchangeRate').withArgs(parseUnits('1.2', 18));
    }

    // 3. can borrow up to 0.816666 mBTC (remaining: 0.816666 - 0.4 = 0.416666 mBTC)
    await withSnapshot(async () => {
      expect(await Cauldron.isSolvent(user)).to.be.eq(true);

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.416667'))).to.be.revertedWith('Cauldron: user insolvent');

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.416666'))).to.emit(Cauldron, 'LogBorrow');
    });

    // 7. borrow 0.1 mBTC (= 0.12 BTC, 0.12 shares)
    {
      const tx = await Cauldron.connect(user).borrow(user, parseBTC('0.1'));

      // mbtc: mimted to user
      await expect(tx).to.changeTokenBalance(mBTC, user, parseBTC('0.1'));

      // share not updated
      await expect(tx).to.changeTokenBalance(Strategy, Account, parseBTC('0'));
      await expect(tx).to.changeTokenBalance(Strategy, user, parseBTC('0'));
      await expect(tx).to.changeTokenBalance(Strategy, Cauldron, parseBTC('0'));

      // borrow state
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);

      expect(totalBorrow.base).to.be.eq(parseBTC('0.5'));
      expect(totalBorrow.elastic).to.be.eq(parseBTC('0.5'));
      expect(userBorrowPart).to.be.eq(parseBTC('0.5'));
    }

    // 6. update exchange rate: 1.2 -> 2.0 (1 mBTC = 2.0 BTC)
    {
      await MockPriceOracle__mBTC_USD.set(parseUnits('200000', 18));
      const tx = await Cauldron.updateExchangeRate();
      await expect(tx).to.to.emit(Cauldron, 'LogExchangeRate').withArgs(parseUnits('2.0', 18));
    }

    // 7. the borrowing is under liquidation
    expect(await Cauldron.isSolvent(user)).to.be.eq(false);

    // 8. liquidate
    {
      // setup liquidator mBTC balance
      await setERC20Balance(await mBTC.getAddress(), liquidator.address, parseBTC('100'), `0x52c63247e1f47db19d5ce0460030c497f067ca4cebf71ba98eeadabe20bace00`);
      expect(await mBTC.balanceOf(liquidator.address)).to.be.eq(parseBTC('100'));

      // approve mBTC to Cauldron
      await mBTC.connect(liquidator).approve(Cauldron, MaxUint256);

      const tx = await Cauldron.connect(liquidator).liquidate(
        [user],
        [
          // parseBTC("0.5")
          parseBTC('0.49751244'), // 0.5 / 1.005 = 0.49751244
        ],
        liquidator,
        ZeroAddress,
        '0x',
      );
      await expect(tx).to.emit(Cauldron, 'LogLiquidation').withArgs(
        liquidator, // from
        user, // user
        liquidator, // to
        parseBTC('1.0'), // collateralShare
        parseBTC('0.49751244'), // borrowAmount
        parseBTC('0.49751244'), // borrowPart
      );

      // additional cost for `a percentual fee share to sSpell holders`
      // liquidation cost = borrow amount + borrow amount * (liq multiplier - 1) * distribition part
      //                  = 0.49751244    + 0.49751244    * (1.005 - 1)          * 0.1
      //                  = 0.49751244    + 0.00024875
      //                  = 0.49776119
      await expect(tx).to.changeTokenBalance(mBTC, liquidator, parseBTC('-0.49776119'));
      await expect(tx).to.changeTokenBalance(collateral, liquidator, parseBTC('1.0'));

      // liquidator pnl
      //  - loss   = 0.49776119 mBTC (why borrowAmount x 1.00049999...?)
      //  - profit = 1.0 BTC
      //  - net    = 1.0 BTC - 0.49776119 mBTC * 2.0 mBTC/BTC
      //           = 1.0 - 0.49776119 * 2.0
      //           = 0.00447762 BTC (0.00447762%)
      //
      // borrower pnl
      //  - loss   = 1.0 BTC
      //  - profit = 0.5 mBTC
      //  - net    = 0.5 mBTC * 2.0 mBTC/BTC - 1.0 BTC
      //           = 0.5 * 2.0 - 1.0
      //           = 0.0 BTC
      //  - potention loss for remaining borrow (0.5 - 0.49776119 = 0.00223881 mBTC), but it is not mendatory to repay
      //
      // potention loss * mBTC rate > liquidator net pnl
      // 0.00248756 * 2.0 = 0.00497512 > 0.00447762 (liquidator net pnl)
    }

    // 9. user is still insolvent
    expect(await Cauldron.isSolvent(user)).to.be.false;

    // 10. liquidator can repay the remaining borrow (actually, user have to do this)
    {
      const tx = await Cauldron.connect(liquidator).repay(user, parseBTC('0.00248756'));
      await expect(tx).to.changeTokenBalance(mBTC, liquidator, parseBTC('-0.00248756'));
    }

    // 11. user is solvent now
    expect(await Cauldron.isSolvent(user)).to.be.true;
  });
});
