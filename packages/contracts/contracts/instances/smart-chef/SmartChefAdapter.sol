// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.23;

import {Rebase} from "@boringcrypto/boring-solidity/contracts/libraries/BoringRebase.sol";

import {IERC4626} from "@openzeppelin/contracts/interfaces/IERC4626.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";

import {AccountConstant} from "../../account/AccountConstant.sol";
import {AccountStorage} from "../../account/AccountStorage.sol";
import {AccountBase} from "../../account/AccountBase.sol";

import {MockSmartChefStrategy} from "./MockSmartChefStrategy.sol";

import {IWETH} from "../../interfaces/IWETH.sol";

import {IAccount} from "../../interfaces/IAccount.sol";
import {IAccountFactory} from "../../interfaces/IAccountFactory.sol";
import {ICallPolicy} from "../../interfaces/ICallPolicy.sol";
import {ICauldron} from "../../interfaces/ICauldron.sol";
import {IAdapter} from "../../interfaces/IAdapter.sol";

/**
 * @title SmartChefAdapter
 * @author Magni Finance
 * @notice Adapter contract that integrates Magni Finance's Cauldron system with PancakeSwap SmartChef staking pools
 * @dev This adapter enables Cauldrons to interact with PancakeSwap-style SmartChef contracts,
 *      allowing users to earn staking rewards while using their staked tokens as collateral
 *      for borrowing MagniToken. The adapter manages the staking/unstaking process and
 *      handles reward distribution.
 *
 *      Key features:
 *      - Automatic staking: Deposits collateral into SmartChef for yield generation
 *      - Reward harvesting: Accumulates staking rewards in the background
 *      - Share tracking: Maintains 1:1 share-to-asset ratio for simplicity
 *      - Restricted transfers: Prevents unauthorized share transfers (canTransferShare = false)
 *
 *      Architecture integration:
 *      - Works with MockSmartChefStrategy for testing and demonstration
 *      - Integrates with Magni Finance's lending architecture via IAdapter interface
 *      - Provides yield generation on top of basic collateral functionality
 *
 *      Security considerations:
 *      - Uses SafeERC20 for all token transfers
 *      - Restricts deposits and redemptions to this contract only
 *      - Properly handles precision factors for reward calculations
 */
contract SmartChefAdapter is IAdapter, AccountBase {
    using SafeERC20 for IERC20;

    /// @inheritdoc IAdapter
    bool public constant override canTransferShare = false;

    MockSmartChefStrategy public immutable chef;
    IERC20 public immutable rewardToken;
    IERC20 public immutable stakedToken;
    uint256 public immutable PRECISION_FACTOR;

    /**
     * @notice Creates a new SmartChefAdapter instance
     * @param weth_ The WETH contract address for ETH handling capabilities
     * @param _chef The MockSmartChefStrategy contract to integrate with
     * @dev The adapter automatically extracts key parameters from the SmartChef:
     *      - rewardToken: Token distributed as staking rewards
     *      - stakedToken: Token that users stake (also serves as collateral)
     *      - PRECISION_FACTOR: Used for accurate reward calculations
     *
     *      These immutable references ensure gas-efficient operations and
     *      prevent configuration drift during the adapter's lifetime.
     */
    constructor(address weth_, MockSmartChefStrategy _chef) AccountBase(weth_) {
        chef = _chef;
        rewardToken = _chef.rewardToken();
        stakedToken = _chef.stakedToken();
        PRECISION_FACTOR = _chef.PRECISION_FACTOR();
    }

    /**
     * @notice Deposits assets into the SmartChef staking pool and returns shares
     * @param assets_ The amount of assets to deposit and stake
     * @param receiver_ The address that should receive the shares (must be this contract)
     * @param pull_ Whether to pull the assets from the sender
     * @return shares The amount of shares minted (equals assets_ in this 1:1 adapter)
     * @dev This function performs the following operations:
     *      1. Validates that receiver is this contract (security restriction)
     *      2. Transfers staked tokens from caller to this adapter
     *      3. Approves the SmartChef contract to spend the tokens
     *      4. Stakes the tokens in the SmartChef pool
     *      5. Returns shares equal to the deposited amount
     *
     *      The staking process automatically begins earning rewards for the depositor.
     *      Security note: Only allows deposits to this contract to maintain proper
     *      accounting and prevent unauthorized share distribution.
     */
    function deposit(
        address collateral_,
        uint256 assets_,
        address receiver_,
        bool pull_
    ) external override returns (uint256 shares) {
        require(collateral_ == address(stakedToken), "collateral_ != stakedToken");
        require(receiver_ == address(this), "Cannot deposit to another account");

        if (pull_) stakedToken.safeTransferFrom(msg.sender, address(this), assets_);

        stakedToken.forceApprove(address(chef), assets_);

        chef.deposit(assets_);

        shares = assets_;
    }

    /**
     * @notice Redeems shares by unstaking from SmartChef and returning assets
     * @param shares_ The amount of shares to redeem
     * @param recipient_ The address that will receive the unstaked assets
     * @param owner_ The owner of the shares being redeemed (must be this contract)
     * @return assets The amount of assets unstaked and transferred
     * @dev This function performs the following operations:
     *      1. Validates that owner is this contract (security restriction)
     *      2. Withdraws (unstakes) the specified amount from SmartChef
     *      3. Transfers assets to recipient if different from this contract
     *
     *      The unstaking process also harvests any pending rewards, which remain
     *      with the SmartChef contract. Security note: Only allows redemption from
     *      this contract to maintain proper accounting.
     */
    function redeem(
        address collateral_,
        uint256 shares_,
        address recipient_,
        address owner_
    ) external override returns (uint256 assets) {
        require(collateral_ == address(stakedToken), "collateral_ != stakedToken");
        require(owner_ == address(this), "Cannot redeem from another account");

        assets = chef.withdraw(shares_);

        if (recipient_ != address(this)) {
            stakedToken.safeTransfer(recipient_, assets);
        }
    }

    /**
     * @notice Returns the share balance of an account in the SmartChef pool
     * @param account The address to query the share balance for
     * @return The amount of shares (staked tokens) owned by the account
     * @dev Queries the SmartChef contract's userInfo mapping to get the staked amount.
     *      The second return value (reward debt) is ignored as we only need the stake amount.
     */
    function sharesOf(address account) external view override returns (uint256) {
        (uint256 amount, ) = chef.userInfo(account);
        return amount;
    }

    /**
     * @notice Converts shares to their underlying asset value
     * @param shares The amount of shares to convert
     * @return The equivalent amount of underlying assets (always equals shares)
     * @dev This adapter maintains a 1:1 conversion rate between shares and assets.
     *      While the SmartChef generates rewards, the share-to-asset ratio for
     *      collateral purposes remains constant for simplicity.
     */
    function convertToAssets(address collateral_, uint256 shares) external view returns (uint256) {
        require(collateral_ == address(stakedToken), "collateral_ != stakedToken");
        // no share to assets price
        return shares;
    }

    /**
     * @notice Converts assets to their share value
     * @param assets The amount of assets to convert
     * @return The equivalent amount of shares (always equals assets)
     * @dev This adapter maintains a 1:1 conversion rate between assets and shares.
     *      The underlying SmartChef may accrue rewards, but for collateral calculation
     *      purposes, the conversion remains simple and predictable.
     */
    function convertToShares(address collateral_, uint256 assets) external view returns (uint256) {
        require(collateral_ == address(stakedToken), "collateral_ != stakedToken");
        // no share to assets price
        return assets;
    }

    /**
     * @notice Returns the total assets and shares as a Rebase struct based on SmartChef metrics
     * @return A Rebase struct containing:
     *         - elastic: Accumulated rewards per share (scaled by precision factor)
     *         - base: Base unit equivalent to 10^(stakedToken decimals)
     * @dev This function provides SmartChef-specific totals used by Cauldrons for:
     *      - Reward rate calculations
     *      - Interest accrual computations that account for staking yields
     *      - Integration with Magni Finance's broader accounting system
     *
     *      The elastic value represents the cumulative reward rate while base provides
     *      the reference scale for calculations. This differs from simple adapters as
     *      it incorporates yield generation metrics from the underlying staking pool.
     */
    function totals() external view returns (Rebase memory) {
        uint256 accTokenPerShare = chef.accTokenPerShare();
        uint8 stakedTokenDecimals = IERC20Metadata(address(stakedToken)).decimals();

        return
            Rebase({elastic: uint128(accTokenPerShare / PRECISION_FACTOR), base: uint128(10 ** stakedTokenDecimals)});
    }
}
