import hre from 'hardhat';

import { ZeroAddress, formatUnits, parseEther, parseUnits } from 'ethers';

import { expect } from 'chai';

import { sleep } from '@IHB1-Foundation/magni-common';
import { getContractAddress } from '@lib';
import { loadFixture, takeSnapshot } from '@nomicfoundation/hardhat-network-helpers';
import { getTokenNetChange, skipIfNotNetwork, snapshotHook, withSnapshot } from '@test/utils';

async function deploy() {}

describe('Kaia mainnet test', function () {
  let context: Awaited<ReturnType<typeof deploy>>;
  snapshotHook();

  beforeEach(async function () {
    skipIfNotNetwork.call(this, 'kaia-mainnet');

    context = await loadFixture(deploy);
  });

  describe('Swapscanner (wgcKAIA)', function () {
    it('stake{value: 1 ether}()', async function () {
      const signer = await hre.ethers.getSigners().then((s) => s[0]);

      const gcKAIA = await hre.ethers.getContractAt('GCKLAYV2', '0x999999999939ba65abb254339eec0b2a0dac80e9');
      const wgcKAIA = await hre.ethers.getContractAt('WGCKLAY', '0xa9999999c3d05fb75ce7230e0d22f5625527d583');

      const feeData = await hre.ethers.provider.getFeeData();

      const abi = ['function stake() payable'];
      const contractInterface = new hre.ethers.Interface(abi);
      const data = contractInterface.encodeFunctionData('stake', []);

      const assets = parseUnits('1', 18);

      const gcKAIABalance0 = await gcKAIA.balanceOf(signer.address);

      await withSnapshot(async () => {
        const tx = await signer.sendTransaction({
          to: gcKAIA, // swapscanner's staking contract / deposit native, receive gcKLAY
          value: assets,
          data,
          gasPrice: feeData.gasPrice,
        });

        const gcKAIABalance1 = await gcKAIA.balanceOf(signer.address);

        expect(gcKAIABalance1).to.be.eq(gcKAIABalance0 + assets - 1n); // -1n error (maybe rounding error...)
        await expect(tx).to.changeTokenBalance(gcKAIA, signer, assets - 1n); // -1n error (maybe rounding error...)

        const n = await getTokenNetChange(tx);
        await n.inspect();

        const shares = await wgcKAIA.getWGCKLAYByGCKLAY(assets);
        console.log('shares for 1 gcKLAY', formatUnits(shares, 18));

        await gcKAIA.connect(signer).approve(wgcKAIA, assets, {
          gasPrice: feeData.gasPrice,
        });
        const wrapTx = await wgcKAIA.connect(signer).wrap(assets, {
          gasPrice: feeData.gasPrice,
        });

        await expect(wrapTx).to.changeTokenBalance(gcKAIA, signer, -(assets - 1n));
        await expect(wrapTx).to.changeTokenBalance(wgcKAIA, signer, shares);
      });
    });
  });

  describe('Lair Finance (stKAIA)', function () {
    const isLive = true; // because mainnet
    const CONTRACT_ADDRESSES = {
      NodeController: isLive ? '0x7949597f453592B782EC9036Af27d63Ed9774b2d' : '0x1A8268e91f408fF75fe279f142ef80479936F8Aa',
      Reward: isLive ? '0x78C161B678f9788c3EfE4c55bAC9a7B193d1c663' : '0xa5661F260E4d29aA3D8e031a990F5f2C92AFB311',
      RestakingManager: isLive ? '0x66611Ba2aa5deB46e6138aD21a202b40ecE5b6AB' : '0x002344B88392e5C50F33E29CDd346F625405dCB1',
      VaultManager: isLive ? '0x9D3008d922B8244130Fb5A388Bd0eA8B18242aAB' : '0x8df804bCc021F42faC12E924771C00F92A11c5A9',
      VaultManagerHelper: isLive ? '0x8f51FF37516BF8aa9C67aEe3EBcca0193079043f' : '0x8Cf785ea2bADe62694167A6fB5080ceA0e813c10',
      VaultSwap: isLive ? '0x21B6441062338470A697bd0c2aC87Db9F64F13bC' : '0xE9f0cbFDC8fC9D37Ad114B8A199c5b832e0d6c82',
      LairAirdrop: isLive ? '0x564Dcb72EfE3100e3fFCBB5f443a3D925FCFE4b8' : ZeroAddress,
    };
    const RestakingManagerAddress = isLive ? '0x66611Ba2aa5deB46e6138aD21a202b40ecE5b6AB' : '0x002344B88392e5C50F33E29CDd346F625405dCB1';
    const StakingTokenAddress = isLive ? '0x42952B873ed6f7f0A7E4992E2a9818E3A9001995' : '0xE6c96a881383827575Db257639736eA0b55Ea68d';

    const stKAIAAddress = isLive ? '0x42952B873ed6f7f0A7E4992E2a9818E3A9001995' : '0xe6c96a881383827575db257639736ea0b55ea68d';

    const ValidatorAddressMap = {
      Bughole: isLive ? '0x1856E6fDbF8FF701Fa1aB295E1bf229ABaB56899' : '0xa9c0b7A4B0B9D5af0627400850A11c5685F15B4A',
      StableLab: isLive ? '0x9fA8A1dE3295A286b5e51dDEd41D08c417dF45A8' : ZeroAddress,
      Everstake: isLive ? '0x1Fc1D283b357A92300c6da8dEE30b49c2ab68a03' : ZeroAddress,
      Delight: isLive ? '0x81fee6C3022FD0B0238cb273529C814acCC02a97' : ZeroAddress,
    };

    it('stake(Bughole)', async function () {
      const signer = await hre.ethers.getSigners().then((s) => s[0]);
      const feeData = await hre.ethers.provider.getFeeData();

      const stKAIA = await hre.ethers.getContractAt('ILiarStakingToken', stKAIAAddress);
      expect(await stKAIA.symbol()).to.be.eq('stKAIA');

      const feeRatio = await stKAIA.getFeeRatio();
      console.log('feeRatio', feeRatio);

      console.log('getNodeControllerAddress', await stKAIA.getNodeControllerAddress());

      const assets = parseUnits('1', 18);
      const shares = await stKAIA.getRatioStakingTokenByNativeToken(assets);

      await withSnapshot(async () => {
        const tx = await stKAIA.connect(signer).stake(ValidatorAddressMap.Bughole, { value: assets, gasPrice: feeData.gasPrice });
        const actualBalance = await stKAIA.balanceOf(signer.address);
        const diff = actualBalance - shares;
        const percent = (diff * 10000n) / shares;
        console.log({
          actualBalance: formatUnits(actualBalance, 18),
          shares: formatUnits(shares, 18),
          diff: formatUnits(diff, 18),
          percent,
          percent_100: (diff * 1000000n) / shares,
        });
        expect(percent).to.be.lessThan(5n); // within 0.5% range

        expect(actualBalance).to.be.closeTo(shares, shares / 1000n); // within 0.1% range
      });
    });

    it('stKAIA.getRatioStakingTokenByNativeToken(1 ether)', async function () {
      const stKAIA = await hre.ethers.getContractAt('ILiarStakingToken', stKAIAAddress);
      expect(await stKAIA.getRatioStakingTokenByNativeToken(parseEther('1'))).to.closeTo(parseEther('0.94'), parseEther('0.01')); // within 1%
    });

    it('stKAIA.getRatioNativeTokenByStakingToken(1 ether)', async function () {
      const stKAIA = await hre.ethers.getContractAt('ILiarStakingToken', stKAIAAddress);
      expect(await stKAIA.getRatioNativeTokenByStakingToken(parseEther('1'))).to.closeTo(parseEther('1.06'), parseEther('0.01')); // within 1%
    });
  });

  describe('Orakl Network', function () {
    const KAIA_USDT_PROXY_ADDRESS = '0x9254cd72f207cc231a2307eac5e4bfa316eb0c2e'; // $0.15
    const KAIA_USDT_FEED_ADDRESS = '0xe5eaed32b3abc15657d703d4996d830b7a064da4';

    const BTC_USDT_PROXY_ADDRESS = '0x60893bbd0fea7d6dbd94a85a4f1897ad68d93394'; // $100k
    const BTC_USDT_FEED_ADDRESS = '0x624c060ea3fe93321e40530f3f7e587545d594aa';

    it('KAIA-USDT', async function () {
      const proxy = await hre.ethers.getContractAt('IOraklFeedProxy', KAIA_USDT_FEED_ADDRESS);

      expect(await proxy.decimals()).to.be.eq(8);

      const { answer } = await proxy.latestRoundData();
      expect(answer).to.be.closeTo(parseUnits('0.15', 8), parseUnits('0.2', 8)); // within 0.2 USDT
    });

    it('BTC-USDT', async function () {
      const proxy = await hre.ethers.getContractAt('IOraklFeedProxy', BTC_USDT_FEED_ADDRESS);

      expect(await proxy.decimals()).to.be.eq(8);

      const { answer } = await proxy.latestRoundData();
      expect(answer).to.be.closeTo(parseUnits('100000', 8), parseUnits('100000', 8)); // within 100k USDT
    });
  });
});
