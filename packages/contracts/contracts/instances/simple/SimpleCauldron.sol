// SPDX-License-Identifier: UNLICENSED

pragma solidity >=0.8.0;

import "../../cauldrons/Cauldron.sol";

/**
 * @title SimpleCauldron
 * @author Magni Finance
 * @notice A specialized Cauldron implementation for simple collateral holding without yield strategies
 * @dev This cauldron is designed to work with SimpleAdapter instances where the strategy contract
 *      is the same as the collateral token. This creates a direct lending market where collateral
 *      is held without any yield generation or external protocol integration.
 *
 *      Key characteristics:
 *      - Direct collateral holding: No yield generation or strategy complexity
 *      - Strategy equals collateral: Enforces that strategy address matches collateral token
 *      - Simplified operations: Reduces gas costs by eliminating strategy interactions
 *      - Testing and development: Ideal for simple lending scenarios and testing
 *
 *      Architecture:
 *      - Inherits all core lending functionality from base Cauldron contract
 *      - Adds validation to ensure strategy and collateral addresses match
 *      - Works seamlessly with SimpleAdapter for 1:1 asset management
 *
 *      Use cases:
 *      - Simple lending without yield optimization
 *      - Development and testing environments
 *      - Assets where external strategy integration is not desired
 *      - Minimal gas cost lending operations
 */
contract SimpleCauldron is Cauldron {
    /**
     * @notice Creates a new SimpleCauldron master contract
     * @param mToken_ The MagniToken contract address
     * @dev This constructor is only used for the initial master contract.
     *      Subsequent cauldron instances are created via proxy clones and
     *      initialized through the initialize() function.
     *
     *      Initializers are disabled to prevent the master contract from
     *      being initialized, ensuring it can only serve as a template.
     */
    constructor(IMagniToken mToken_) Cauldron(mToken_) {
        _disableInitializers();
    }

    /**
     * @notice Initializes a new SimpleCauldron instance with the provided parameters
     * @param params The initialization parameters including collateral, strategy, oracle, and fees
     * @dev This function is called when creating a new cauldron instance via proxy clone.
     *      It enforces that the strategy address equals the collateral address, which is
     *      the key requirement for SimpleCauldron functionality.
     *
     *      The requirement ensures that:
     *      - No external strategy integration is attempted
     *      - Collateral is managed directly without yield generation
     *      - Gas costs are minimized by avoiding strategy interactions
     *      - The SimpleAdapter can properly manage assets with 1:1 ratios
     *
     *      Reverts if:
     *      - Strategy address doesn't match collateral address
     *      - Any parent initialization requirements are not met
     */
    function initialize(InitParams calldata params) public payable override initializer {
        require(address(params.strategy) == address(params.collateral), "strategy != collateral");
        super.initialize(params);
    }
}
