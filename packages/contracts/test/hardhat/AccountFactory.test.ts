import { expect } from 'chai';

import { anyValue } from '@nomicfoundation/hardhat-chai-matchers/withArgs';
import { skipIfNotNetwork } from '@test/utils';

import { TestContextType, deploy__hardhat, loadTestContext__hardhat } from './deploy';

describe('AccountFactory', function () {
  let context: TestContextType;

  beforeEach('deploy contracts', async function () {
    skipIfNotNetwork.call(this, 'hardhat');

    const deployed = await deploy__hardhat({ disableLog: true, disableTracer: true });
    if (!deployed) this.skip();
    context = await loadTestContext__hardhat();
  });

  it('createAccount()', async function () {
    const {
      contracts: { AccountFactory },
      accounts: {
        users: [user],
      },
    } = context;

    expect(await AccountFactory.isAccount(AccountFactory)).to.be.false;
    expect(await AccountFactory.isAccount(user)).to.be.false;

    const tx = await AccountFactory.connect(user)['createAccount()']();
    expect(tx).to.emit(AccountFactory, 'AccountCreated').withArgs(
      user, // accountOwner
      anyValue, // account
    );

    const userAccount = await AccountFactory.accounts(user);

    expect(await AccountFactory.isAccount(userAccount)).to.be.true;
    expect(await AccountFactory.isAccount(user)).to.be.false;
  });

  it('createAccount(referrer)', async function () {
    const {
      contracts: { AccountFactory },
      accounts: {
        users: [user, referrer],
      },
    } = context;

    expect(await AccountFactory.isAccount(AccountFactory)).to.be.false;
    expect(await AccountFactory.isAccount(user)).to.be.false;

    const tx = await AccountFactory.connect(user)['createAccount(address)'](referrer);
    expect(tx).to.emit(AccountFactory, 'AccountCreated').withArgs(
      user, // accountOwner
      anyValue, // account
    );
    expect(tx).to.emit(AccountFactory, 'ReferralAdded').withArgs(
      referrer, // referrer
      anyValue, // account
      user, // accountOwner
    );

    const userAccount = await AccountFactory.accounts(user);

    expect(await AccountFactory.isAccount(userAccount)).to.be.true;
    expect(await AccountFactory.isAccount(user)).to.be.false;

    expect(await AccountFactory.getReferredAccountsCount(referrer)).to.equal(1);
    expect((await AccountFactory.getReferredAccounts(referrer, 0, 1))[0]).to.equal(userAccount);
  });
});
