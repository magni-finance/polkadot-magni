import hre from 'hardhat';

import { MaxUint256, ZeroAddress, parseUnits } from 'ethers';

import { expect } from 'chai';

import { parseBTC } from '@IHB1-Foundation/magni-common';
import { anyValue } from '@nomicfoundation/hardhat-chai-matchers/withArgs';
import { TestContextType, deploy__hardhat, loadTestContext__hardhat } from '@test/hardhat/deploy';
import { setERC20Balance, skipIfNotNetwork, withSnapshot } from '@test/utils';
import { Account__factory } from '@typechain-types';

describe('MockSmartChef', function () {
  let context: TestContextType;

  beforeEach('deploy contracts', async function () {
    skipIfNotNetwork.call(this, 'hardhat');

    const deployed = await deploy__hardhat({ disableLog: true, disableTracer: true });
    if (!deployed) this.skip();
    context = await loadTestContext__hardhat();
  });

  it('MockSmartChef - simple test', async function () {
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
        SmartChefCauldron__BTC_WETH,
        MockSmartChefStrategy__BTC_WETH,
        SmartChefAdapter__BTC_WETH,
      },
      accounts: {
        liquidator,
        users: [user],
      },
    } = context;

    // contract naming
    const mKAIA = MagniToken__mBTC;
    const collateral = MockBTC;
    const Cauldron = SmartChefCauldron__BTC_WETH;
    const Strategy = MockSmartChefStrategy__BTC_WETH;
    const Adapter = SmartChefAdapter__BTC_WETH;

    // initial state check
    expect(await mKAIA.balanceOf(user)).to.be.eq(0);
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

    // 2. deposit 1.0 BTC to strategy
    {
      await collateral.connect(user).approve(Account, MaxUint256);
      const tx = await Account.connect(user).deposit(Adapter, await collateral.getAddress(), parseBTC('1'), Account);

      // BTC: user -> strategy
      await expect(tx).to.changeTokenBalance(collateral, user, parseBTC('-1'));
      await expect(tx).to.changeTokenBalance(collateral, Strategy, parseBTC('1'));

      // share: minted to user
      expect(await Adapter.sharesOf(Account)).to.be.equals(parseBTC('1'));
    }

    // 3. can borrow up to 0.98 mKAIA
    await withSnapshot(async () => {
      expect(await Cauldron.isSolvent(user)).to.be.eq(true);

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.98001'))).to.be.revertedWith('Cauldron: user insolvent');

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.98'))).to.emit(Cauldron, 'LogBorrow');

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.00001'))).to.be.revertedWith('Cauldron: user insolvent');
    });

    // 4. borrow 0.5 mKAIA from cauldron
    {
      const tx = await Cauldron.connect(user).borrow(user, parseBTC('0.5'));

      // mbtc: mimted to user
      await expect(tx).to.changeTokenBalance(mKAIA, user, parseBTC('0.5'));

      // share not updated
      expect(await Adapter.sharesOf(Account)).to.be.equal(parseBTC('1'));
      expect(await Adapter.sharesOf(user)).to.be.equal(parseBTC('0'));
      expect(await Adapter.sharesOf(Cauldron)).to.be.equal(parseBTC('0'));

      // borrow state
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);

      expect(totalBorrow.base).to.be.eq(parseBTC('0.5'));
      expect(totalBorrow.elastic).to.be.eq(parseBTC('0.5'));
      expect(userBorrowPart).to.be.eq(parseBTC('0.5'));
    }

    // 5. repay 0.1 mKAIA to cauldron
    {
      await mKAIA.connect(user).approve(Cauldron, MaxUint256);
      const tx = await Cauldron.connect(user).repay(user, parseBTC('0.1'));

      // burn repayed mKAIA
      await expect(tx).to.changeTokenBalance(mKAIA, user, parseBTC('-0.1'));

      // borrow state
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);

      expect(totalBorrow.base).to.be.eq(parseBTC('0.4'));
      expect(totalBorrow.elastic).to.be.eq(parseBTC('0.4'));
      expect(userBorrowPart).to.be.eq(parseBTC('0.4'));
    }

    // 6. update exchange rate: 1.0 -> 1.2 (1 mKAIA = 1.2 BTC)
    {
      await MockPriceOracle__mBTC_USD.set(parseUnits('120000', 18));
      const tx = await Cauldron.updateExchangeRate();
      await expect(tx).to.to.emit(Cauldron, 'LogExchangeRate').withArgs(parseUnits('1.2', 18));
    }

    // 3. can borrow up to 0.816666 mKAIA (remaining: 0.816666 - 0.4 = 0.416666 mKAIA)
    await withSnapshot(async () => {
      expect(await Cauldron.isSolvent(user)).to.be.eq(true);

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.416667'))).to.be.revertedWith('Cauldron: user insolvent');

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.416666'))).to.emit(Cauldron, 'LogBorrow');
    });

    // 7. borrow 0.1 mKAIA (= 0.12 BTC, 0.12 shares)
    {
      const tx = await Cauldron.connect(user).borrow(user, parseBTC('0.1'));

      // mbtc: mimted to user
      await expect(tx).to.changeTokenBalance(mKAIA, user, parseBTC('0.1'));

      // share not updated
      expect(await Adapter.sharesOf(Account)).to.be.equal(parseBTC('1'));
      expect(await Adapter.sharesOf(user)).to.be.equal(parseBTC('0'));
      expect(await Adapter.sharesOf(Cauldron)).to.be.equal(parseBTC('0'));

      // borrow state
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);

      expect(totalBorrow.base).to.be.eq(parseBTC('0.5'));
      expect(totalBorrow.elastic).to.be.eq(parseBTC('0.5'));
      expect(userBorrowPart).to.be.eq(parseBTC('0.5'));
    }

    // 6. update exchange rate: 1.2 -> 2.0 (1 mKAIA = 2.0 BTC)
    {
      await MockPriceOracle__mBTC_USD.set(parseUnits('200000', 18));
      const tx = await Cauldron.updateExchangeRate();
      await expect(tx).to.to.emit(Cauldron, 'LogExchangeRate').withArgs(parseUnits('2.0', 18));
    }

    // 7. the borrowing is under liquidation
    expect(await Cauldron.isSolvent(user)).to.be.eq(false);

    // 8. liquidate
    {
      // setup liquidator mKAIA balance
      await setERC20Balance(
        await mKAIA.getAddress(),
        liquidator.address,
        parseBTC('100'),
        `0x52c63247e1f47db19d5ce0460030c497f067ca4cebf71ba98eeadabe20bace00`,
      );
      expect(await mKAIA.balanceOf(liquidator.address)).to.be.eq(parseBTC('100'));

      // approve mKAIA to Cauldron
      await mKAIA.connect(liquidator).approve(Cauldron, MaxUint256);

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
      await expect(tx).to.changeTokenBalance(mKAIA, liquidator, parseBTC('-0.49776119'));
      await expect(tx).to.changeTokenBalance(collateral, liquidator, parseBTC('1.0'));

      // liquidator pnl
      //  - loss   = 0.49776119 mKAIA (why borrowAmount x 1.00049999...?)
      //  - profit = 1.0 BTC
      //  - net    = 1.0 BTC - 0.49776119 mKAIA * 2.0 mKAIA/BTC
      //           = 1.0 - 0.49776119 * 2.0
      //           = 0.00447762 BTC (0.00447762%)
      //
      // borrower pnl
      //  - loss   = 1.0 BTC
      //  - profit = 0.5 mKAIA
      //  - net    = 0.5 mKAIA * 2.0 mKAIA/BTC - 1.0 BTC
      //           = 0.5 * 2.0 - 1.0
      //           = 0.0 BTC
      //  - potention loss for remaining borrow (0.5 - 0.49776119 = 0.00223881 mKAIA), but it is not mendatory to repay
      //
      // potention loss * mKAIA rate > liquidator net pnl
      // 0.00248756 * 2.0 = 0.00497512 > 0.00447762 (liquidator net pnl)
    }

    // 9. user is still insolvent
    expect(await Cauldron.isSolvent(user)).to.be.false;

    // 10. liquidator can repay the remaining borrow (actually, user have to do this)
    {
      const tx = await Cauldron.connect(liquidator).repay(user, parseBTC('0.00248756'));
      await expect(tx).to.changeTokenBalance(mKAIA, liquidator, parseBTC('-0.00248756'));
    }

    // 11. user is solvent now
    expect(await Cauldron.isSolvent(user)).to.be.true;
  });
});
