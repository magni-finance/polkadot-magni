// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.23;

import {Rebase} from "@boringcrypto/boring-solidity/contracts/libraries/BoringRebase.sol";

import {IERC4626} from "@openzeppelin/contracts/interfaces/IERC4626.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

import {AccountConstant} from "../../account/AccountConstant.sol";
import {AccountStorage} from "../../account/AccountStorage.sol";
import {AccountBase} from "../../account/AccountBase.sol";

import {IWETH} from "../../interfaces/IWETH.sol";

import {IAccount} from "../../interfaces/IAccount.sol";
import {IAccountFactory} from "../../interfaces/IAccountFactory.sol";
import {ICallPolicy} from "../../interfaces/ICallPolicy.sol";
import {ICauldron} from "../../interfaces/ICauldron.sol";
import {IAdapter} from "../../interfaces/IAdapter.sol";

/**
 * @title SimpleAdapter
 * @author Magni Finance
 * @notice A simple adapter that holds collateral tokens without yield generation
 * @dev This adapter provides basic collateral management functionality for Magni Finance's
 *      Cauldron system without integrating with external yield-generating protocols.
 *      It implements a 1:1 share-to-asset ratio where shares equal assets.
 *
 *      Key characteristics:
 *      - No yield generation: Assets are held directly without earning yield
 *      - 1:1 conversion: shares always equal assets (no premium or discount)
 *      - Direct token management: Handles ERC20 tokens with SafeERC20
 *      - Restricted operations: Only allows this contract as receiver/owner for security
 *
 *      Use cases:
 *      - Simple collateral holding without yield optimization
 *      - Testing and development environments
 *      - Assets where yield generation is not desired or available
 *
 *      Security considerations:
 *      - Uses SafeERC20 for all token transfers
 *      - Restricts deposit receiver to this contract only
 *      - Restricts redeem owner to this contract only
 */
contract SimpleAdapter is IAdapter, AccountBase {
    using SafeERC20 for IERC20;

    // immutables
    IERC20 public immutable asset;

    /// @inheritdoc IAdapter
    bool public constant override canTransferShare = true;

    /**
     * @notice Creates a new SimpleAdapter instance
     * @param weth_ The WETH contract address for ETH handling capabilities
     * @param asset_ The ERC20 token that this adapter will manage as collateral
     * @dev The adapter stores the asset reference and inherits WETH functionality
     *      from AccountBase for handling ETH deposits and withdrawals
     */
    constructor(address weth_, IERC20 asset_) AccountBase(weth_) {
        asset = asset_;
    }

    /**
     * @notice Deposits assets into the adapter and returns shares
     * @param assets_ The amount of assets to deposit
     * @param receiver_ The address that should receive the shares (must be this contract)
     * @param pull_ Whether to pull the assets from the sender
     * @return shares The amount of shares minted (equals assets_ in this 1:1 adapter)
     * @dev This function:
     *      1. Validates that receiver is this contract (security restriction)
     *      2. Converts assets to shares using 1:1 ratio
     *      3. Transfers assets from caller to this contract using SafeERC20
     *
     *      Security note: Only allows deposits to this contract to maintain proper
     *      accounting and prevent unauthorized share distribution
     */
    function deposit(
        address collateral_,
        uint256 assets_,
        address receiver_,
        bool pull_
    ) external override returns (uint256 shares) {
        require(receiver_ == address(this), "receiver_ != this");
        require(collateral_ == address(asset), "collateral_ != asset");
        shares = convertToShares(collateral_, assets_);
        if (pull_) asset.safeTransferFrom(msg.sender, address(this), assets_);
    }

    /**
     * @notice Redeems shares for underlying assets
     * @param shares_ The amount of shares to redeem
     * @param recipient_ The address that will receive the assets
     * @param owner_ The owner of the shares being redeemed (must be this contract)
     * @return assets The amount of assets transferred to recipient (equals shares_ in this 1:1 adapter)
     * @dev This function:
     *      1. Validates that owner is this contract (security restriction)
     *      2. Converts shares to assets using 1:1 ratio
     *      3. Transfers assets to recipient using SafeERC20
     *
     *      Security note: Only allows redemption from this contract to maintain proper
     *      accounting and prevent unauthorized asset withdrawals
     */
    function redeem(
        address collateral_,
        uint256 shares_,
        address recipient_,
        address owner_
    ) external override returns (uint256 assets) {
        require(owner_ == address(this), "owner_ != this");
        require(collateral_ == address(asset), "collateral_ != asset");
        assets = convertToAssets(collateral_, shares_);
        asset.safeTransfer(recipient_, assets);
    }

    /**
     * @notice Returns the share balance of an account
     * @param account The address to query the share balance for
     * @return The amount of shares owned by the account (equals their asset balance)
     * @dev In this simple adapter, shares are represented by the account's asset balance
     *      since we maintain a 1:1 share-to-asset ratio
     */
    function sharesOf(address account) external view override returns (uint256) {
        return asset.balanceOf(account);
    }

    /**
     * @notice Converts shares to their underlying asset value
     * @param shares The amount of shares to convert
     * @return The equivalent amount of underlying assets (always equals shares)
     * @dev This adapter maintains a 1:1 conversion rate as it doesn't generate yield
     *      or have any price appreciation mechanism
     */
    function convertToAssets(address collateral_, uint256 shares) public view returns (uint256) {
        require(collateral_ == address(asset), "collateral_ != asset");
        return shares;
    }

    /**
     * @notice Converts assets to their share value
     * @param assets The amount of assets to convert
     * @return The equivalent amount of shares (always equals assets)
     * @dev This adapter maintains a 1:1 conversion rate as it doesn't generate yield
     *      or have any share appreciation mechanism
     */
    function convertToShares(address collateral_, uint256 assets) public view returns (uint256) {
        require(collateral_ == address(asset), "collateral_ != asset");
        return assets;
    }

    /**
     * @notice Returns the total assets and shares managed by this adapter
     * @return A Rebase struct containing:
     *         - elastic: Total assets held by this adapter (asset balance of this contract)
     *         - base: Total shares representing those assets (same as elastic for 1:1 ratio)
     * @dev This function provides the data structure used by Cauldrons for:
     *      - Tracking total collateral in the system
     *      - Calculating user collateral positions
     *      - Managing the share-to-asset conversion rate
     *
     *      In SimpleAdapter, since there's no explicit yield generation:
     *      - elastic == base (1:1 ratio maintained)
     *      - Both values equal the adapter's asset balance
     *      - No rebase or yield accrual occurs over time
     *
     *      This differs from yield-generating adapters where elastic can grow
     *      relative to base as yield accrues, creating a premium on shares.
     */
    function totals() external pure returns (Rebase memory) {
        return Rebase({elastic: uint128(1), base: uint128(1)});
    }
}
