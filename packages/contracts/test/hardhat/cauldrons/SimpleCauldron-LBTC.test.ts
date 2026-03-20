import hre from 'hardhat';

import { MaxUint256, ZeroAddress, formatUnits, parseEther, parseUnits } from 'ethers';

import { expect } from 'chai';

import { BigIntMath, parseBTC } from '@IHB1-Foundation/magni-common';
import { anyValue } from '@nomicfoundation/hardhat-chai-matchers/withArgs';
import { SignerWithAddress } from '@nomicfoundation/hardhat-ethers/signers';
import { TestContextType, deploy__hardhat, loadTestContext__hardhat } from '@test/hardhat/deploy';
import { setERC20Balance, skipIfNotNetwork, withSnapshot } from '@test/utils';
import { AccountFactory, Account__factory, Cauldron, IAdapter, MagniToken, MockLST, MockPriceOracle } from '@typechain-types';

describe('SimpleCauldron (LBTC)', function () {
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
        MockLBTC,

        // price oracle
        MockPriceOracle__mBTC_USD,

        // cauldron
        SimpleCauldron__LBTC,
        SimpleAdapter__LBTC,
      },
      accounts: {
        liquidator,
        users: [user],
      },
    } = context;

    // contract naming
    const mBTC = MagniToken__mBTC;
    const collateral = MockLBTC;
    const Cauldron = SimpleCauldron__LBTC;
    const Adapter = SimpleAdapter__LBTC;

    // initial state check
    expect(await mBTC.balanceOf(user)).to.be.eq(0);
    expect(await collateral.balanceOf(user)).to.be.gt(parseBTC('10'));
    expect(await Cauldron.exchangeRate()).to.be.lt(parseUnits('1', 18)); // LBTC/BTC price is 1.0x
    expect(await Cauldron.exchangeRate()).to.be.eq(BigIntMath.winv(await collateral.initialRate())); // mBTC/LBTC price is inverse of LBTC/BTC at first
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

    // 2. deposit LBTC in worth of 1.0 mBTC directly to adapter (no strategy)
    {
      const exchangeRate = await Cauldron.exchangeRate();
      const collateralAmount = BigIntMath.wmul(parseBTC('1.0'), exchangeRate);
      expect(collateralAmount).to.be.lt(parseBTC('1.0')); // because exchange rate is < 1.0

      await collateral.connect(user).approve(Account, MaxUint256);
      const tx = await Account.connect(user).deposit(Adapter, await collateral.getAddress(), collateralAmount, Account);

      // LBTC: user -> Account (SimpleAdapter holds tokens directly)
      await expect(tx).to.changeTokenBalance(collateral, user, -collateralAmount);
      await expect(tx).to.changeTokenBalance(collateral, Account, collateralAmount);

      // verify adapter state
      expect(await Adapter.sharesOf(Account)).to.be.eq(collateralAmount);
      expect(await Adapter.convertToAssets(await collateral.getAddress(), collateralAmount)).to.be.eq(collateralAmount); // 1:1 conversion
    }

    // 3. can borrow up to 0.98 mBTC - 1 wei (98% LTV with 100% COLLATERIZATION_RATE)
    await withSnapshot(async () => {
      expect(await Cauldron.isSolvent(user)).to.be.eq(true);

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.98000000'))).to.be.revertedWith('Cauldron: user insolvent');

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.97999999'))).to.emit(Cauldron, 'LogBorrow');

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.00000001'))).to.be.revertedWith('Cauldron: user insolvent');
    });

    // 4. borrow 0.5 mBTC from cauldron
    {
      const tx = await Cauldron.connect(user).borrow(user, parseBTC('0.5'));

      // mBTC: minted to user
      await expect(tx).to.changeTokenBalance(mBTC, user, parseBTC('0.5'));

      // shares not changed (no strategy interaction)
      await expect(tx).to.changeTokenBalance(MockLBTC, Account, parseBTC('0'));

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

    // 6. increase exchange rate to 1.2 x initial rate
    {
      const exchangeRate = await Cauldron.exchangeRate();
      await MockPriceOracle__mBTC_USD.set(parseUnits('120000', 18));
      const tx = await Cauldron.updateExchangeRate();
      await expect(tx)
        .to.to.emit(Cauldron, 'LogExchangeRate')
        .withArgs((exchangeRate * 120n) / 100n);
    }

    // 7. can borrow up to 0.816666 mBTC (remaining: 0.816666 - 0.4 = 0.416666 mBTC)
    await withSnapshot(async () => {
      expect(await Cauldron.isSolvent(user)).to.be.eq(true);

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.416667'))).to.be.revertedWith('Cauldron: user insolvent');

      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user).borrow(user, parseBTC('0.416666'))).to.emit(Cauldron, 'LogBorrow');
    });

    // 8. borrow 0.1 mBTC
    {
      const tx = await Cauldron.connect(user).borrow(user, parseBTC('0.1'));

      // mbtc: mimted to user
      await expect(tx).to.changeTokenBalance(mBTC, user, parseBTC('0.1'));

      // collateral not updated
      await expect(tx).to.changeTokenBalance(MockLBTC, Account, parseBTC('0'));
      await expect(tx).to.changeTokenBalance(MockLBTC, user, parseBTC('0'));
      await expect(tx).to.changeTokenBalance(MockLBTC, Cauldron, parseBTC('0'));

      // borrow state
      const totalBorrow = await Cauldron.totalBorrow();
      const userBorrowPart = await Cauldron.userBorrowPart(user);

      expect(totalBorrow.base).to.be.eq(parseBTC('0.5'));
      expect(totalBorrow.elastic).to.be.eq(parseBTC('0.5'));
      expect(userBorrowPart).to.be.eq(parseBTC('0.5'));
    }

    // 9. increase exchange rate to 2.0 x initial rate
    {
      const exchangeRate = await Cauldron.exchangeRate();
      await MockPriceOracle__mBTC_USD.set(parseUnits('200000', 18));
      const tx = await Cauldron.updateExchangeRate();
      await expect(tx)
        .to.to.emit(Cauldron, 'LogExchangeRate')
        .withArgs((exchangeRate * 200n) / 120n + 2n); // +2 to adjust rounding errors
    }

    // 10. the borrowing is under liquidation
    expect(await Cauldron.isSolvent(user)).to.be.eq(false);

    // 11. liquidate
    {
      const exchangeRate = await Cauldron.exchangeRate();
      expect(exchangeRate).to.be.eq(BigIntMath.winv(await collateral.initialRate()) * 2n); // doubled from initial rate

      // setup liquidator mBTC balance
      await setERC20Balance(await mBTC.getAddress(), liquidator.address, parseBTC('100'), `0x52c63247e1f47db19d5ce0460030c497f067ca4cebf71ba98eeadabe20bace00`);
      expect(await mBTC.balanceOf(liquidator.address)).to.be.eq(parseBTC('100'));

      // approve mBTC to Cauldron
      await mBTC.connect(liquidator).approve(Cauldron, MaxUint256);

      const tx = await Cauldron.connect(liquidator).liquidate(
        [user],
        [
          parseBTC('0.49751243'), // 0.5 / 1.005 = 0.49751244, -1 wei to adjust rounding errors
        ],
        liquidator,
        ZeroAddress,
        '0x',
      );
      await expect(tx)
        .to.emit(Cauldron, 'LogLiquidation')
        .withArgs(
          liquidator, // from
          user, // user
          liquidator, // to
          BigIntMath.wdiv(parseBTC('1.0'), parseUnits('1.01')) - 1n, // collateralShare = 1.0 LBTC * BTC/LBTC rate = 1.0 / 1.01
          parseBTC('0.49751243'), // borrowAmount (-1 offset)
          parseBTC('0.49751243'), // borrowPart (-1 offset)
        );

      // additional cost for `a percentual fee share to sSpell holders`
      // liquidation cost = borrow amount + borrow amount * (liq multiplier - 1) * distribition part
      //                  = 0.49751243    + 0.49751243    * (1.005 - 1)          * 0.1
      //                  = 0.49751243    + 0.00024875
      //                  = 0.49776118
      await expect(tx).to.changeTokenBalance(mBTC, liquidator, parseBTC('-0.49776118'));
      await expect(tx).to.changeTokenBalance(collateral, liquidator, BigIntMath.wdiv(parseBTC('1.0'), parseUnits('1.01')) - 1n);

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

    // 12. user is still insolvent
    expect(await Cauldron.isSolvent(user)).to.be.false;

    // 13. liquidator can repay the remaining borrow (actually, user have to do this)
    {
      const tx = await Cauldron.connect(liquidator).repay(user, parseBTC('0.00248757'));
      await expect(tx).to.changeTokenBalance(mBTC, liquidator, parseBTC('-0.00248757'));
    }

    // 14. user is solvent now
    expect(await Cauldron.isSolvent(user)).to.be.true;
  });

  describe('comprehensive test suite', function () {
    let mToken: MagniToken;
    let collateral: MockLST;
    let Cauldron: Cauldron;
    let Adapter: IAdapter;
    let AccountFactory: AccountFactory;
    let MockPriceOracle__mBTC_USD: MockPriceOracle;
    let liquidator: SignerWithAddress;
    let deployer: SignerWithAddress;
    let user1: SignerWithAddress;
    let user2: SignerWithAddress;

    beforeEach(async function () {
      const ctx = context;
      // Common contracts
      AccountFactory = ctx.contracts.AccountFactory;
      mToken = ctx.contracts.MagniToken__mBTC;
      collateral = ctx.contracts.MockLBTC;

      // Cauldron and adapter
      Cauldron = ctx.contracts.SimpleCauldron__LBTC;
      Adapter = ctx.contracts.SimpleAdapter__LBTC;

      // Oracle
      MockPriceOracle__mBTC_USD = ctx.contracts.MockPriceOracle__mBTC_USD;

      // Accounts
      liquidator = ctx.accounts.liquidator;
      deployer = ctx.accounts.deployer;
      user1 = ctx.accounts.users[0];
      user2 = ctx.accounts.users[1];
    });

    // Test Suite 1: SimpleAdapter Characteristics
    it('should maintain 1:1 conversion ratio', async function () {
      // Test various amounts for 1:1 conversion
      const testAmounts = [parseBTC('0.001'), parseBTC('0.1'), parseBTC('1'), parseBTC('10'), parseBTC('100')];

      for (const amount of testAmounts) {
        expect(await Adapter.convertToShares(await collateral.getAddress(), amount)).to.be.eq(amount);
        expect(await Adapter.convertToAssets(await collateral.getAddress(), amount)).to.be.eq(amount);
      }
    });

    it('should store tokens directly in adapter', async function () {
      // Create account
      await AccountFactory.connect(user1)['createAccount()']();
      const Account = Account__factory.connect(await AccountFactory.accounts(user1), user1);

      // Deposit collateral
      const depositAmount = parseBTC('5');
      await collateral.connect(user1).approve(Account, MaxUint256);
      await Account.connect(user1).deposit(Adapter, await collateral.getAddress(), depositAmount, Account);

      // Verify tokens are held by Account (not by any strategy)
      expect(await collateral.balanceOf(Account)).to.be.eq(depositAmount);
      expect(await Adapter.sharesOf(Account)).to.be.eq(depositAmount);

      // Verify no strategy exists
      expect(await Cauldron.strategy()).to.be.eq(collateral); // SimpleAdapter holds tokens directly
    });

    // Test Suite 2: Multi-User Borrowing Scenarios
    it('should handle multiple users borrowing independently', async function () {
      // Create accounts for both users
      await AccountFactory.connect(user1)['createAccount()']();
      await AccountFactory.connect(user2)['createAccount()']();

      const Account1 = Account__factory.connect(await AccountFactory.accounts(user1), user1);
      const Account2 = Account__factory.connect(await AccountFactory.accounts(user2), user2);

      // Both users deposit collateral
      await collateral.connect(user1).approve(Account1, MaxUint256);
      await collateral.connect(user2).approve(Account2, MaxUint256);

      await Account1.connect(user1).deposit(Adapter, await collateral.getAddress(), parseBTC('2'), Account1);
      await Account2.connect(user2).deposit(Adapter, await collateral.getAddress(), parseBTC('3'), Account2);

      // Test starts here
      // User 1 borrows
      await Cauldron.connect(user1).borrow(user1, parseBTC('1'));
      expect(await Cauldron.userBorrowPart(user1)).to.be.eq(parseBTC('1'));

      // User 2 borrows
      await Cauldron.connect(user2).borrow(user2, parseBTC('1.5'));
      expect(await Cauldron.userBorrowPart(user2)).to.be.eq(parseBTC('1.5'));

      // Check total borrow
      const totalBorrow = await Cauldron.totalBorrow();
      expect(totalBorrow.base).to.be.eq(parseBTC('2.5'));
      expect(totalBorrow.elastic).to.be.eq(parseBTC('2.5'));

      // Both users should be solvent
      expect(await Cauldron.isSolvent(user1)).to.be.true;
      expect(await Cauldron.isSolvent(user2)).to.be.true;
    });

    it('should handle selective liquidation', async function () {
      // Create accounts for both users
      await AccountFactory.connect(user1)['createAccount()']();
      await AccountFactory.connect(user2)['createAccount()']();

      const Account1 = Account__factory.connect(await AccountFactory.accounts(user1), user1);
      const Account2 = Account__factory.connect(await AccountFactory.accounts(user2), user2);

      // User1 deposits less collateral, User2 deposits more
      await collateral.connect(user1).approve(Account1, MaxUint256);
      await collateral.connect(user2).approve(Account2, MaxUint256);

      await Account1.connect(user1).deposit(Adapter, await collateral.getAddress(), parseBTC('2'), Account1);
      await Account2.connect(user2).deposit(Adapter, await collateral.getAddress(), parseBTC('5'), Account2); // More collateral

      // Test starts here
      // User1 borrows close to max (95% of limit), User2 borrows conservatively (50% of limit)
      await Cauldron.connect(user1).borrow(user1, parseBTC('1.9')); // 1.9/2 = 95% LTV
      await Cauldron.connect(user2).borrow(user2, parseBTC('2.4')); // 2.4/5 = 48% LTV

      // Change exchange rate to 1.05 (5% increase) - enough to make user1 insolvent but not user2
      // User1: 1.9 * 1.05 = 1.995 > 2 * 0.98 = 1.96 (insolvent)
      // User2: 2.4 * 1.05 = 2.52 < 5 * 0.98 = 4.9 (still solvent)
      await MockPriceOracle__mBTC_USD.set(parseUnits('105000', 18));
      await Cauldron.updateExchangeRate();

      // User1 should be insolvent, user2 still solvent
      expect(await Cauldron.isSolvent(user1)).to.be.false;
      expect(await Cauldron.isSolvent(user2)).to.be.true;

      // Setup and execute liquidation for user1 only
      await setERC20Balance(
        await mToken.getAddress(),
        liquidator.address,
        parseBTC('100'),
        `0x52c63247e1f47db19d5ce0460030c497f067ca4cebf71ba98eeadabe20bace00`,
      );
      await mToken.connect(liquidator).approve(Cauldron, MaxUint256);

      const tx = await Cauldron.connect(liquidator).liquidate(
        [user1],
        [parseBTC('1.89054726')], // 1.9 / 1.005 (liquidation multiplier)
        liquidator,
        ZeroAddress,
        '0x',
      );

      await expect(tx).to.emit(Cauldron, 'LogLiquidation');

      // User1's debt should be nearly cleared
      expect(await Cauldron.userBorrowPart(user1)).to.be.lt(parseBTC('0.01'));

      // User2's debt should remain unchanged
      expect(await Cauldron.userBorrowPart(user2)).to.be.eq(parseBTC('2.4'));
    });

    // Test Suite 3: Edge Cases and Boundary Conditions
    it('should handle minimum borrow amounts', async function () {
      await AccountFactory.connect(user1)['createAccount()']();
      const Account = Account__factory.connect(await AccountFactory.accounts(user1), user1);
      // Deposit collateral
      await collateral.connect(user1).approve(Account, MaxUint256);
      await Account.connect(user1).deposit(Adapter, await collateral.getAddress(), parseBTC('1'), Account);

      // Try to borrow minimum amount
      const minAmount = 1n; // 1 wei
      await expect(Cauldron.connect(user1).borrow(user1, minAmount)).to.emit(Cauldron, 'LogBorrow');

      const borrowPart = await Cauldron.userBorrowPart(user1);
      expect(borrowPart).to.be.gt(0);
    });

    it('should handle maximum collateral deposits', async function () {
      await AccountFactory.connect(user1)['createAccount()']();
      const Account = Account__factory.connect(await AccountFactory.accounts(user1), user1);

      // Deposit large amount
      const largeAmount = parseBTC('1000');
      await collateral.connect(user1).approve(Account, MaxUint256);
      await Account.connect(user1).deposit(Adapter, await collateral.getAddress(), largeAmount, Account);

      // Verify adapter can handle large amounts
      expect(await Adapter.sharesOf(Account)).to.be.eq(largeAmount);
      expect(await collateral.balanceOf(Account)).to.be.eq(largeAmount);
    });

    it('should prevent borrowing with zero collateral', async function () {
      await AccountFactory.connect(user1)['createAccount()']();

      // Try to borrow without any collateral
      hre.tracer.ignoreNext = true;
      await expect(Cauldron.connect(user1).borrow(user1, parseBTC('0.1'))).to.be.revertedWith('Cauldron: user insolvent');
    });

    it('should handle rapid exchange rate fluctuations', async function () {
      await AccountFactory.connect(user1)['createAccount()']();
      const Account = Account__factory.connect(await AccountFactory.accounts(user1), user1);

      // Deposit collateral and borrow
      await collateral.connect(user1).approve(Account, MaxUint256);
      await Account.connect(user1).deposit(Adapter, await collateral.getAddress(), parseBTC('1'), Account);
      await Cauldron.connect(user1).borrow(user1, parseBTC('0.5'));

      // Simulate rapid price changes
      const priceChanges = [parseUnits('110000', 18), parseUnits('95000', 18), parseUnits('125000', 18), parseUnits('80000', 18), parseUnits('150000', 18)];

      for (const price of priceChanges) {
        await MockPriceOracle__mBTC_USD.set(price);
        await Cauldron.updateExchangeRate();

        // Check solvency after each change
        const isSolvent = await Cauldron.isSolvent(user1);

        // User should be insolvent when exchangeRate > 1.96
        // Since exchangeRate = mBTC_price / BTC_price
        // With BTC at 100,000: exchangeRate > 1.96 means mBTC_price > 196,000
        if (price > parseUnits('196000', 18)) {
          expect(isSolvent, `when price is ${formatUnits(price, 18)}`).to.be.false;
        } else {
          expect(isSolvent, `when price is ${formatUnits(price, 18)}`).to.be.true;
        }
      }
    });

    // Test Suite 4: Collateral Withdrawal Scenarios
    it('should allow partial withdrawal when solvent', async function () {
      await AccountFactory.connect(user1)['createAccount()']();
      const Account = Account__factory.connect(await AccountFactory.accounts(user1), user1);

      // Deposit 5 BTC collateral
      await collateral.connect(user1).approve(Account, MaxUint256);
      await Account.connect(user1).deposit(Adapter, await collateral.getAddress(), parseBTC('5'), Account);

      // Borrow 2 mBTC (well under limit)
      await Cauldron.connect(user1).borrow(user1, parseBTC('2'));

      // Should be able to withdraw some collateral while maintaining solvency
      const withdrawAmount = parseBTC('2');
      // For SimpleAdapter, we redeem directly through the Account
      const tx = await Account.connect(user1).redeem(Adapter, await collateral.getAddress(), withdrawAmount, user1, Account);

      await expect(tx).to.changeTokenBalance(collateral, user1, withdrawAmount);
      await expect(tx).to.changeTokenBalance(collateral, Account, parseBTC('-2'));

      // Should still be solvent with 3 BTC collateral and 2 mBTC debt
      expect(await Cauldron.isSolvent(user1)).to.be.true;
    });

    it('should prevent withdrawal that causes insolvency', async function () {
      await AccountFactory.connect(user1)['createAccount()']();
      const Account = Account__factory.connect(await AccountFactory.accounts(user1), user1);

      // Deposit 5 BTC collateral
      await collateral.connect(user1).approve(Account, MaxUint256);
      await Account.connect(user1).deposit(Adapter, await collateral.getAddress(), parseBTC('5'), Account);

      // Borrow 4.5 mBTC (close to limit with 5 BTC collateral)
      await Cauldron.connect(user1).borrow(user1, parseBTC('4.5'));

      // Try to withdraw too much collateral
      // hre.tracer.ignoreNext = true;
      await expect(Account.connect(user1).redeem(Adapter, await collateral.getAddress(), parseBTC('4.5'), user1, Account)).to.be.revertedWithCustomError(
        Account,
        'NotSolvent',
      );

      // But should allow small withdrawal
      const redeemTx = await Account.connect(user1).redeem(Adapter, await collateral.getAddress(), parseBTC('0.01'), user1, Account);
      await expect(redeemTx).to.changeTokenBalance(collateral, user1, parseBTC('0.01'));
      await expect(redeemTx).to.changeTokenBalance(collateral, Account, parseBTC('-0.01'));
    });

    it('should allow full withdrawal after full repayment', async function () {
      await AccountFactory.connect(user1)['createAccount()']();
      const Account = Account__factory.connect(await AccountFactory.accounts(user1), user1);

      // Deposit 5 BTC collateral
      await collateral.connect(user1).approve(Account, MaxUint256);
      await Account.connect(user1).deposit(Adapter, await collateral.getAddress(), parseBTC('5'), Account);

      // Borrow and then repay everything
      await Cauldron.connect(user1).borrow(user1, parseBTC('2'));
      await mToken.connect(user1).approve(Cauldron, MaxUint256);
      await Cauldron.connect(user1).repay(user1, parseBTC('2'));

      // Should be able to withdraw all collateral
      const tx = await Account.connect(user1).redeem(Adapter, await collateral.getAddress(), parseBTC('5'), user1, Account);

      await expect(tx).to.changeTokenBalance(collateral, user1, parseBTC('5'));
      await expect(tx).to.changeTokenBalance(collateral, Account, parseBTC('-5'));

      // Verify clean state
      expect(await Adapter.sharesOf(Account)).to.be.eq(0);
      expect(await Cauldron.userBorrowPart(user1)).to.be.eq(0);
    });

    // Test Suite 5: Interest Accrual and Fees
    it('should accrue interest over time', async function () {
      await AccountFactory.connect(user1)['createAccount()']();
      const Account = Account__factory.connect(await AccountFactory.accounts(user1), user1);

      await collateral.connect(user1).approve(Account, MaxUint256);
      await Account.connect(user1).deposit(Adapter, await collateral.getAddress(), parseBTC('10'), Account);

      // Borrow initial amount
      await Cauldron.connect(user1).borrow(user1, parseBTC('5'));

      const initialBorrow = await Cauldron.totalBorrow();

      // Advance time by 1 year
      await hre.network.provider.send('evm_increaseTime', [365 * 24 * 60 * 60]);
      await hre.network.provider.send('evm_mine');

      // Trigger accrual
      await Cauldron.accrue();

      const finalBorrow = await Cauldron.totalBorrow();

      // Elastic should have increased due to interest
      expect(finalBorrow.elastic).to.be.gt(initialBorrow.elastic);
      // Base should remain the same
      expect(finalBorrow.base).to.be.eq(initialBorrow.base);
    });

    it('should track fees earned', async function () {
      // Set opening fee to 0.01%
      await Cauldron.connect(deployer).setBorrowOpeningFee(parseUnits('0.0001', 5));

      await AccountFactory.connect(user1)['createAccount()']();
      const Account = Account__factory.connect(await AccountFactory.accounts(user1), user1);

      await collateral.connect(user1).approve(Account, MaxUint256);
      await Account.connect(user1).deposit(Adapter, await collateral.getAddress(), parseBTC('10'), Account);

      const initialFees = (await Cauldron.accrueInfo()).feesEarned;

      // Multiple borrows to accumulate opening fees
      await Cauldron.connect(user1).borrow(user1, parseBTC('1'));
      await Cauldron.connect(user1).borrow(user1, parseBTC('1'));
      await Cauldron.connect(user1).borrow(user1, parseBTC('1'));

      const finalFees = (await Cauldron.accrueInfo()).feesEarned;
      expect(finalFees).to.be.gt(initialFees);
    });

    // Test Suite 6: Cross-Collateral Testing (wstETH)
    it('should work with different collateral types', async function () {
      const wstETHCauldron = context.contracts.SimpleCauldron__wstETH;
      const wstETHAdapter = context.contracts.SimpleAdapter__wstETH;
      const wstETH = context.contracts.MockwstETH;

      // Create account and deposit wstETH
      await AccountFactory.connect(user2)['createAccount()']();
      const Account = Account__factory.connect(await AccountFactory.accounts(user2), user2);

      await wstETH.connect(user2).approve(Account, MaxUint256);
      await Account.connect(user2).deposit(wstETHAdapter, await wstETH.getAddress(), parseEther('10'), Account);

      // Verify wstETH is held directly by Account
      expect(await wstETH.balanceOf(Account)).to.be.eq(parseEther('10'));
      expect(await wstETHAdapter.sharesOf(Account)).to.be.eq(parseEther('10'));

      // Borrow against wstETH collateral
      await wstETHCauldron.connect(user2).borrow(user2, parseBTC('0.01'));

      // Verify borrowing worked
      expect(await mToken.balanceOf(user2)).to.be.eq(parseBTC('0.01'));
      expect(await wstETHCauldron.userBorrowPart(user2)).to.be.eq(parseBTC('0.01'));
    });
  });
});
