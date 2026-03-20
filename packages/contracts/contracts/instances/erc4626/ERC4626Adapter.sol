// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.23;

import {Rebase} from "@boringcrypto/boring-solidity/contracts/libraries/BoringRebase.sol";

import {IERC4626} from "@openzeppelin/contracts/interfaces/IERC4626.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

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
 * @title ERC4626Adapter
 * @author Magni Finance
 * @notice Adapter contract that bridges Magni Finance's Cauldron system with ERC4626-compliant vaults
 * @dev This adapter enables Cauldrons to interact with any ERC4626 vault, providing standardized
 *      deposit/redeem functionality and share accounting. It implements the IAdapter interface
 *      to ensure compatibility with Magni Finance's lending architecture.
 *
 *      The adapter pattern allows Magni Finance to integrate with various yield-generating
 *      protocols without modifying the core Cauldron logic. For ERC4626 vaults, this means:
 *      - Seamless collateral deposits into yield strategies
 *      - Automatic yield accrual to depositors
 *      - Standardized share-to-asset conversion
 *
 *      Security considerations:
 *      - Uses SafeERC20 for all token transfers
 *      - Implements proper approval management
 *      - Inherits security features from AccountBase
 */
contract ERC4626Adapter is IAdapter, AccountBase {
    using SafeERC20 for IERC20;

    // immutables
    /// @notice The ERC4626 vault contract that this adapter integrates with
    IERC4626 public immutable erc4626;

    /// @notice The underlying asset token accepted by the ERC4626 vault
    IERC20 public immutable asset;

    /// @inheritdoc IAdapter
    bool public constant override canTransferShare = true;

    /**
     * @notice Creates a new ERC4626Adapter instance
     * @param weth_ The WETH contract address for ETH handling capabilities
     * @param erc4626_ The ERC4626 vault contract to integrate with
     * @dev The adapter automatically extracts the underlying asset from the vault
     *      and sets up the necessary references for deposit/redeem operations
     */
    constructor(address weth_, IERC4626 erc4626_) AccountBase(weth_) {
        erc4626 = erc4626_;
        asset = IERC20(erc4626_.asset());
    }

    /**
     * @notice Deposits assets into the ERC4626 vault and mints shares to the receiver
     * @param assets_ The amount of underlying assets to deposit
     * @param receiver_ The address that will receive the minted vault shares
     * @param pull_ Whether to pull the assets from the sender
     * @return shares The amount of vault shares minted to the receiver
     * @dev This function:
     *      1. Transfers assets from the caller to this adapter
     *      2. Approves the vault to spend the assets
     *      3. Deposits assets into the vault
     *      4. Returns shares directly to the receiver
     *
     *      Uses SafeERC20's safeTransferFrom and forceApprove for secure transfers
     */
    function deposit(
        address collateral_,
        uint256 assets_,
        address receiver_,
        bool pull_
    ) external override returns (uint256 shares) {
        require(collateral_ == address(asset), "collateral_ != asset");
        if (pull_) asset.safeTransferFrom(msg.sender, address(this), assets_);

        asset.forceApprove(address(erc4626), assets_);
        return erc4626.deposit(assets_, receiver_);
    }

    /**
     * @notice Redeems vault shares for underlying assets
     * @param shares_ The amount of vault shares to redeem
     * @param recipient_ The address that will receive the redeemed assets
     * @param owner_ The owner of the shares being redeemed
     * @return assets The amount of underlying assets returned to the recipient
     * @dev Directly calls the vault's redeem function, which handles:
     *      - Burning the shares from the owner
     *      - Transferring assets to the recipient
     *      - Accounting for any accrued yield
     */
    function redeem(
        address collateral_,
        uint256 shares_,
        address recipient_,
        address owner_
    ) external override returns (uint256 assets) {
        require(collateral_ == address(asset), "collateral_ != asset");
        return erc4626.redeem(shares_, recipient_, owner_);
    }

    /**
     * @notice Returns the vault share balance of an account
     * @param account The address to query the share balance for
     * @return The amount of vault shares owned by the account
     */
    function sharesOf(address account) external view override returns (uint256) {
        return erc4626.balanceOf(account);
    }

    /**
     * @notice Converts vault shares to their underlying asset value
     * @param shares The amount of shares to convert
     * @return The equivalent amount of underlying assets
     * @dev Uses the vault's conversion rate which includes any accrued yield
     */
    function convertToAssets(address collateral_, uint256 shares) external view returns (uint256) {
        require(collateral_ == address(asset), "collateral_ != asset");
        return erc4626.convertToAssets(shares);
    }

    /**
     * @notice Converts underlying assets to their vault share value
     * @param assets The amount of assets to convert
     * @return The equivalent amount of vault shares
     * @dev Uses the vault's conversion rate for accurate share calculations
     */
    function convertToShares(address collateral_, uint256 assets) external view returns (uint256) {
        require(collateral_ == address(asset), "collateral_ != asset");
        return erc4626.convertToShares(assets);
    }

    /**
     * @notice Returns the total assets and shares in the vault as a Rebase struct
     * @return A Rebase struct containing:
     *         - elastic: Total assets managed by the vault (including yield)
     *         - base: Total supply of vault shares
     * @dev This is used by Cauldrons to calculate collateral ratios and interest accrual
     */
    function totals() external view returns (Rebase memory) {
        uint256 totalAssets = erc4626.totalAssets();
        uint256 totalSupply = erc4626.totalSupply();

        return Rebase({elastic: uint128(totalAssets), base: uint128(totalSupply)});
    }
}
