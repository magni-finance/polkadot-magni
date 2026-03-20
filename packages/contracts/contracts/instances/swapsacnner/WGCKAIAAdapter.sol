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

import {IGCKLAYV2} from "../../lib/swapscanner/IGCKLAYV2.sol";
import {IWGCKLAY} from "../../lib/swapscanner/IWGCKLAY.sol";

/**
 * @title WGCKAIAAdapter
 * @author Magni Finance
 * @notice An adapter for STCore that supports deposit and redemption of CORE from/to stCORE
 */
contract WGCKAIAAdapter is IAdapter, AccountBase {
    using SafeERC20 for IERC20;

    // immutables
    IGCKLAYV2 public immutable gcKAIA;
    IWGCKLAY public immutable wgcKAIA;

    /// @inheritdoc IAdapter
    bool public constant override canTransferShare = true;

    constructor(address weth_, IWGCKLAY wgcKAIA_) AccountBase(weth_) {
        wgcKAIA = wgcKAIA_;
        gcKAIA = IGCKLAYV2(payable(wgcKAIA_.GCKLAY()));
    }

    /**
     * @notice Deposits collateral (WCORE or stCORE) and returns stCORE shares
     * @param collateral_ The address of the collateral token (WKAIA, gcKAIA, or wgcKAIA)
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

        if (collateral_ == address(wgcKAIA)) {
            // Direct wgcKAIA deposit - just pull the tokens
            shares = assets_; // 1:1 for wgcKAIA
            if (pull_) {
                IERC20(address(wgcKAIA)).safeTransferFrom(msg.sender, address(this), assets_);
            }
        } else if (collateral_ == address(gcKAIA)) {
            // gcKAIA deposit - wrap to wgcKAIA
            shares = convertToShares(collateral_, assets_);
            if (pull_) {
                IERC20(address(gcKAIA)).safeTransferFrom(msg.sender, address(this), assets_);
            }
            gcKAIA.approve(address(wgcKAIA), assets_);
            wgcKAIA.wrap(assets_);
        } else if (collateral_ == weth) {
            // WKAIA deposit - unwrap WKAIA to KAIA and stake KAIA and wrap gcKAIA to wgcKAIA
            shares = convertToShares(collateral_, assets_);
            if (pull_) {
                // CORE is native token of coredao network, weth represents wrapped CORE
                IERC20(weth).safeTransferFrom(msg.sender, address(this), assets_);
            }
            // Unwrap WKAIA to KAIA
            IWETH(weth).withdraw(assets_);

            // Stake KAIA and receive gcKAIA
            gcKAIA.stake{value: assets_}();

            // Wrap gcKAIA to wgcKAIA
            gcKAIA.approve(address(wgcKAIA), assets_);
            wgcKAIA.wrap(assets_);
        } else {
            revert("Invalid collateral");
        }
    }

    /**
     * @notice This function doesn't redeem stCORE for WCORE because STCore have a delay in redemption.
     *         Instead, it just transfers stCORE to the recipient.
     * @param collateral_ The address of the collateral token (should be wgcKAIA)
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
        // For now, only support wgcKAIA redemption (not WKAIA conversion due to delay)
        require(collateral_ == address(wgcKAIA), "Only wgcKAIA redemption supported");
        assets = convertToAssets(collateral_, shares_);
        IERC20(address(wgcKAIA)).safeTransfer(recipient_, shares_);
    }

    /**
     * @notice Returns the share balance of an account
     * @param account The address to query the share balance for
     * @return The amount of shares owned by the account (equals their asset balance)
     * @dev In this simple adapter, shares are represented by the account's asset balance
     *      since we maintain a 1:1 share-to-asset ratio
     */
    function sharesOf(address account) external view override returns (uint256) {
        return wgcKAIA.balanceOf(account);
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
        require(
            collateral_ == address(wgcKAIA) || collateral_ == address(gcKAIA) || collateral_ == weth,
            "Invalid collateral"
        );

        if (collateral_ == address(wgcKAIA)) {
            // For wgcKAIA, 1:1 mapping
            return shares;
        }

        // NOTE: actual amount is slightly different due to staking fee and internal node fee (-0.0001%)
        return wgcKAIA.getWGCKLAYByGCKLAY(shares);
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
        require(
            collateral_ == address(wgcKAIA) || collateral_ == address(gcKAIA) || collateral_ == weth,
            "Invalid collateral"
        );

        if (collateral_ == address(wgcKAIA)) {
            // For wgcKAIA, 1:1 mapping
            return assets;
        }

        // NOTE: actual amount is slightly different due to staking fee and internal node fee (-0.0001%)
        return wgcKAIA.getGCKLAYByWGCKLAY(assets);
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
