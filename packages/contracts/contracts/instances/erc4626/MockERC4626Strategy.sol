// SPDX-License-Identifier: UNLICENSED

pragma solidity >=0.8.0;

import "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";

import "../../mock/MockERC20.sol";

/**
 * @title MockERC4626Strategy
 * @author Magni Finance
 * @notice A mock ERC4626 vault implementation for testing Magni Finance's ERC4626 adapter integration
 * @dev This contract extends OpenZeppelin's ERC4626 implementation to provide a complete
 *      yield-generating vault for testing purposes. It simulates real-world vault behavior
 *      where assets can appreciate in value over time through external reward distribution.
 *
 *      Key features:
 *      - Full ERC4626 compliance for standardized vault operations
 *      - Manual reward distribution mechanism for testing scenarios
 *      - Share-to-asset price tracking for yield calculation
 *      - Compatible with Magni Finance's ERC4626Adapter system
 *
 *      Testing capabilities:
 *      - Simulates yield generation through distributeReward()
 *      - Allows testing of share appreciation scenarios
 *      - Provides price tracking for frontend integration
 *      - Enables comprehensive adapter testing
 *
 *      Architecture integration:
 *      - Works seamlessly with ERC4626Adapter for Magni Finance integration
 *      - Follows ERC4626 standard for maximum compatibility
 *      - Uses MockERC20 for flexible asset token management during testing
 *
 *      Security considerations:
 *      - Inherits all ERC4626 security features from OpenZeppelin
 *      - Uses trusted MockERC20 for asset token operations
 *      - Designed for testing environments (not production use)
 */
contract MockERC4626Strategy is ERC4626 {
    /**
     * @notice Creates a new MockERC4626Strategy vault instance
     * @param _asset The underlying ERC20 asset token that this vault will manage
     * @param _name The name of the vault token
     * @param _symbol The symbol of the vault token
     * @dev Initializes the vault with the specified asset and token metadata.
     *      The vault inherits all ERC4626 functionality including:
     *      - Deposit/withdraw operations with share minting/burning
     *      - Asset-to-share conversion calculations
     *      - Preview functions for transaction planning
     *
     *      The underlying asset should typically be a MockERC20 token to
     *      enable flexible testing scenarios with reward distribution.
     */
    constructor(IERC20 _asset, string memory _name, string memory _symbol) ERC4626(_asset) ERC20(_name, _symbol) {}

    /**
     * @notice Simulates yield generation by minting additional assets to the vault
     * @param assets The amount of additional assets to mint as rewards/yield
     * @dev This function simulates external yield generation by minting new asset tokens
     *      directly to the vault. This increases the total assets without changing the
     *      total supply of shares, effectively increasing the asset-per-share ratio.
     *
     *      Effects of calling this function:
     *      - Total vault assets increase by the specified amount
     *      - Share holders benefit from increased asset backing per share
     *      - convertToAssets() returns higher values for the same share amounts
     *      - Simulates real-world yield generation scenarios
     *
     *      This function is essential for testing:
     *      - Yield appreciation scenarios
     *      - Share price changes over time
     *      - Magni Finance's handling of appreciating collateral
     *      - Frontend display of yield generation
     */
    function distributeReward(uint256 assets) external {
        MockERC20(payable(asset())).mint(address(this), assets);
    }

    /**
     * @notice Returns the current price of shares in terms of underlying assets
     * @return The amount of assets that 1e18 shares (1 share with 18 decimals) can be redeemed for
     * @dev This function provides an easy way to track the current share price by
     *      calculating how many assets would be received for redeeming 1e18 shares.
     *      This is useful for:
     *      - Frontend display of current share values
     *      - Monitoring yield appreciation over time
     *      - Integration with Magni Finance's pricing systems
     *      - Testing scenarios involving share price changes
     *
     *      The price increases when distributeReward() is called, as more assets
     *      back the same number of shares. A return value greater than 1e18
     *      indicates that shares have appreciated above their initial 1:1 ratio.
     */
    function shareToAssetsPrice() external view returns (uint256) {
        return previewMint(1e18);
    }
}
