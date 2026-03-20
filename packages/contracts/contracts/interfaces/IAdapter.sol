// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.0;

import {Rebase} from "@boringcrypto/boring-solidity/contracts/libraries/BoringRebase.sol";

/**
 * @title IAdapter
 * @author Magni Finance
 * @notice Interface for adapter contracts that bridge Cauldrons with yield-generating strategies
 * @dev Adapters serve as the integration layer between Magni Finance's Cauldron system and
 *      external yield strategies (ERC4626 vaults, SmartChef pools, etc.). They standardize
 *      how collateral is deposited into strategies and how shares are redeemed.
 *
 *      CRITICAL: Adapters are called via delegatecall from Account contracts, meaning:
 *      - Adapters MUST NOT have any storage variables (only immutables and constants)
 *      - All state changes occur in the calling Account's storage context
 *      - Functions execute with the Account's address as msg.sender to external contracts
 *
 *      This design allows Accounts to interact directly with strategies while maintaining
 *      a standardized interface for the Cauldron system.
 */
interface IAdapter {
    /**
     * @notice Deposits assets into the underlying yield strategy and mints shares
     * @param collateral_ The address of the collateral token being deposited
     * @param assets_ The amount of underlying assets (collateral tokens) to deposit
     * @param recipient_ The address that will receive the minted strategy shares
     * @param pull_ Whether to pull the assets from the sender
     * @return shares The amount of strategy shares minted to the recipient
     * @dev This function is called via delegatecall from Account contracts, so:
     *      - msg.sender to the strategy will be the Account contract
     *      - Assets should be transferred from the Account to the strategy
     *      - Shares are minted directly to the recipient (usually the Account itself)
     *      - Must handle approvals if the strategy requires them
     *      - The adapter can handle multiple collateral types based on the collateral_ parameter
     */
    function deposit(
        address collateral_,
        uint256 assets_,
        address recipient_,
        bool pull_
    ) external returns (uint256 shares);

    /**
     * @notice Redeems strategy shares for underlying assets
     * @param collateral_ The address of the collateral token to redeem
     * @param _shares The amount of strategy shares to redeem
     * @param recipient_ The address that will receive the redeemed assets
     * @param owner_ The address that owns the shares being redeemed
     * @return assets The amount of underlying assets returned to the recipient
     * @dev This function is called via delegatecall from Account contracts, so:
     *      - The Account must have approval or ownership of the shares
     *      - Assets are sent directly to the recipient
     *      - Should account for any accrued yield in the redemption
     *      - May revert if the strategy has withdrawal restrictions
     *      - The adapter can handle multiple collateral types based on the collateral_ parameter
     */
    function redeem(
        address collateral_,
        uint256 _shares,
        address recipient_,
        address owner_
    ) external returns (uint256 assets);

    /**
     * @notice Indicates whether strategy shares can be transferred between accounts
     * @return true if shares are transferable (e.g., ERC20/ERC4626 tokens), false if non-transferable (e.g., SmartChef)
     * @dev This affects how Cauldrons handle collateral transfers:
     *      - true: Shares can be moved between accounts (standard ERC20 behavior)
     *      - false: Shares are locked to specific accounts (e.g., staking positions)
     *
     *      Non-transferable shares require special handling during liquidations
     *      and may have restrictions on certain Cauldron operations.
     */
    function canTransferShare() external view returns (bool);

    /**
     * @notice Returns the amount of strategy shares held by a specific account
     * @param account The address to query the share balance for
     * @return The number of strategy shares owned by the account
     * @dev Used by Cauldrons to track user collateral positions.
     *      For transferable shares, this typically calls balanceOf on the strategy token.
     *      For non-transferable shares, this queries the strategy's internal accounting.
     */
    function sharesOf(address account) external view returns (uint256);

    /**
     * @notice Converts strategy shares to their underlying asset value
     * @param collateral_ The address of the collateral token for conversion rate
     * @param shares The amount of strategy shares to convert
     * @return The equivalent amount of underlying assets (including any accrued yield)
     * @dev This conversion rate changes over time as the strategy generates yield.
     *      Used by Cauldrons to:
     *      - Calculate collateral value for borrowing capacity
     *      - Determine liquidation thresholds
     *      - Display user positions in asset terms
     *
     *      The rate should reflect the current redeemable value, not historical cost.
     *      Different collateral types may have different conversion rates.
     */
    function convertToAssets(address collateral_, uint256 shares) external view returns (uint256);

    /**
     * @notice Converts underlying assets to their strategy share value
     * @param collateral_ The address of the collateral token for conversion rate
     * @param assets The amount of underlying assets to convert
     * @return The equivalent amount of strategy shares at current conversion rate
     * @dev This is the inverse of convertToAssets and uses the same exchange rate.
     *      Used by Cauldrons to:
     *      - Calculate shares needed for a target collateral amount
     *      - Determine deposit amounts for specific borrowing capacity
     *      - Preview deposit operations before execution
     *
     *      The rate should match what would be received from an actual deposit.
     *      Different collateral types may have different conversion rates.
     */
    function convertToShares(address collateral_, uint256 assets) external view returns (uint256);

    /**
     * @notice Returns the total assets and shares in the strategy as a Rebase struct
     * @return A Rebase struct where:
     *         - base: Total supply of strategy shares
     *         - elastic: Total value of assets managed by the strategy
     * @dev This replaces BentoBox's totals() function in the original Abracadabra design.
     *      The Rebase struct enables efficient calculations of share-to-asset conversions
     *      and is used by Cauldrons for:
     *      - Interest accrual calculations
     *      - Collateral ratio computations
     *      - System-wide metrics and monitoring
     *
     *      The elastic value should include all yield generated by the strategy.
     */
    function totals() external view returns (Rebase memory);
}
