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

import {ISTCore} from "../../lib/coredao/interfaces/ISTCore.sol";
import {IEarn} from "../../lib/coredao/interfaces/IEarn.sol";

import {ISTCoreAdapterStorage} from "./ISTCoreAdapterStorage.sol";

/**
 * @title STCoreAdapter
 * @author Magni Finance
 * @notice An adapter for STCore that supports deposit and redemption of CORE from/to stCORE
 */
contract STCoreAdapter is IAdapter, AccountBase {
    using SafeERC20 for IERC20;

    // Earn contract's Constants
    uint256 private constant RATE_BASE = 1000000;

    // immutables
    ISTCore public immutable stcore;
    IEarn public immutable earn;
    ISTCoreAdapterStorage public immutable adapterStorage;

    /// @inheritdoc IAdapter
    bool public constant override canTransferShare = true;

    /**
     * @notice Creates a new SimpleAdapter instance
     * @param weth_ The WETH contract address for ETH handling capabilities
     * @param stcore_ The ERC20 token that this adapter will manage as collateral
     * @param earn_ The ERC20 token that this adapter will manage as collateral
     * @param adapterStorage_ The ERC20 token that this adapter will manage as collateral
     * @dev The adapter stores the asset reference and inherits WETH functionality
     *      from AccountBase for handling ETH deposits and withdrawals
     */
    constructor(address weth_, ISTCore stcore_, IEarn earn_, ISTCoreAdapterStorage adapterStorage_) AccountBase(weth_) {
        stcore = stcore_;
        earn = earn_;
        adapterStorage = adapterStorage_;
    }

    /**
     * @notice Deposits collateral (WCORE or stCORE) and returns stCORE shares
     * @param collateral_ The address of the collateral token (weth or stcore)
     * @param assets_ The amount of collateral to deposit
     * @param receiver_ The address that should receive the stCORE
     * @param pull_ Whether to pull the collateral from the sender
     * @return shares The amount of shares minted
     */
    function deposit(
        address collateral_,
        uint256 assets_,
        address receiver_,
        bool pull_
    ) external virtual override returns (uint256 shares) {
        require(receiver_ == address(this), "receiver_ != this");

        if (collateral_ == address(stcore)) {
            // Direct stCORE deposit - just transfer the tokens
            shares = assets_; // 1:1 for stCORE
            if (pull_) {
                IERC20(stcore).safeTransferFrom(msg.sender, address(this), assets_);
            }
        } else if (collateral_ == weth) {
            // WCORE deposit - convert to stCORE
            shares = convertToShares(collateral_, assets_);
            if (pull_) {
                // CORE is native token of coredao network, weth represents wrapped CORE
                IERC20(weth).safeTransferFrom(msg.sender, address(this), assets_);
            }
            // Unwrap WCORE to CORE, now adapter has CORE (which is a native token)
            IWETH(weth).withdraw(assets_);

            // Mint stCORE by depositing CORE into Earn contract
            earn.mint{value: assets_}(adapterStorage.getStcoreMintValidator());
        } else {
            revert("Invalid collateral");
        }
    }

    /**
     * @notice This function doesn't redeem stCORE for WCORE because STCore have a delay in redemption.
     *         Instead, it just transfers stCORE to the recipient.
     * @param collateral_ The address of the collateral token (should be stcore)
     * @param shares_ The amount of stCORE
     * @param recipient_ The address that will receive stCORE
     * @param owner_ The owner of the stCORE
     * @return assets The amount of assets transferred to recipient
     */
    function redeem(
        address collateral_,
        uint256 shares_,
        address recipient_,
        address owner_
    ) external override returns (uint256 assets) {
        require(owner_ == address(this), "owner_ != this");
        // For now, only support stCORE redemption (not WETH conversion due to delay)
        require(collateral_ == address(stcore), "Only stCORE redemption supported");
        assets = convertToAssets(collateral_, shares_);
        IERC20(stcore).safeTransfer(recipient_, shares_);
    }

    /**
     * @notice Returns the share balance of an account
     * @param account The address to query the share balance for
     * @return The amount of shares owned by the account (equals their asset balance)
     * @dev In this simple adapter, shares are represented by the account's asset balance
     *      since we maintain a 1:1 share-to-asset ratio
     */
    function sharesOf(address account) external view override returns (uint256) {
        return stcore.balanceOf(account);
    }

    /**
     * @notice Converts shares to their underlying asset value
     * @param collateral_ The address of the collateral token
     * @param shares The amount of shares to convert (may be precision-scaled by cauldron)
     * @return The equivalent amount of underlying assets
     * @dev The cauldron passes shares that are already precision-scaled, so we just return shares
     *      The exchange rate is already accounted for in the cauldron's exchangeRate calculation
     */
    function convertToAssets(address collateral_, uint256 shares) public view returns (uint256) {
        require(collateral_ == address(stcore) || collateral_ == weth, "Invalid collateral");

        if (collateral_ == address(stcore)) {
            // For stCORE, 1:1 mapping
            return shares;
        }

        // For WETH, convert based on Earn's exchange rate
        uint256 exchangeRate = earn.getCurrentExchangeRate();
        return (shares * exchangeRate) / RATE_BASE;
    }

    /**
     * @notice Converts assets to their share value
     * @param collateral_ The address of the collateral token
     * @param assets The amount of assets to convert
     * @return The equivalent amount of shares
     * @dev For cauldron compatibility, return assets directly
     *      The exchange rate is handled separately by the cauldron's exchange rate oracle
     */
    function convertToShares(address collateral_, uint256 assets) public view returns (uint256) {
        require(collateral_ == address(stcore) || collateral_ == weth, "Invalid collateral");

        if (collateral_ == address(stcore)) {
            // For stCORE, 1:1 mapping
            return assets;
        }

        // For WETH, convert based on Earn's exchange rate
        uint256 exchangeRate = earn.getCurrentExchangeRate();
        return (assets * RATE_BASE) / exchangeRate;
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
