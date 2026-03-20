// SPDX-License-Identifier: UNLICENSED

pragma solidity >=0.8.0;

import "../../cauldrons/Cauldron.sol";

import "./MockSmartChefStrategy.sol";

/**
 * @title SmartChefCauldron
 * @author Magni Finance
 * @notice A specialized Cauldron implementation for integrating with PancakeSwap SmartChef staking pools
 * @dev This cauldron is designed to work with SmartChefAdapter instances that manage collateral
 *      staking in PancakeSwap-style SmartChef contracts. Users can stake their tokens to earn
 *      rewards while simultaneously using those staked tokens as collateral for borrowing MagniToken.
 *
 *      Key characteristics:
 *      - Yield-generating collateral: Collateral automatically earns staking rewards
 *      - Strategy validation: Ensures the strategy's staked token matches the collateral token
 *      - Reward accumulation: Users continue earning staking rewards while borrowing
 *      - Integrated liquidation: Liquidations can unstake collateral when necessary
 *
 *      Architecture:
 *      - Inherits all core lending functionality from base Cauldron contract
 *      - Adds validation to ensure strategy compatibility with collateral token
 *      - Works seamlessly with SmartChefAdapter for staking/unstaking operations
 *      - Integrates with MockSmartChefStrategy for reward distribution
 *
 *      Use cases:
 *      - Leveraged staking: Borrow against staked assets without unstaking
 *      - Yield farming optimization: Maximize returns through lending and staking
 *      - Liquidity provision: Access liquidity while maintaining staking positions
 */
contract SmartChefCauldron is Cauldron {
    /**
     * @notice Creates a new SmartChefCauldron master contract
     * @param mToken_ The MagniToken contract for debt management
     * @dev This constructor is only used for the initial master contract.
     *      Subsequent cauldron instances are created via proxy clones and
     *      initialized through the initialize() function.
     *
     *      Initializers are disabled to prevent the master contract from
     *      being initialized, ensuring it can only serve as a template for
     *      creating SmartChef-integrated lending markets.
     */
    constructor(IMagniToken mToken_) Cauldron(mToken_) {
        _disableInitializers();
    }

    /**
     * @notice Initializes a new SmartChefCauldron instance with the provided parameters
     * @param params The initialization parameters including collateral, strategy, oracle, and fees
     * @dev This function is called when creating a new cauldron instance via proxy clone.
     *      It enforces that the strategy's staked token matches the collateral token, which is
     *      essential for proper SmartChef integration.
     *
     *      The validation ensures that:
     *      - The SmartChef strategy can properly stake the collateral tokens
     *      - Token flows remain consistent between collateral deposits and staking operations
     *      - Users can earn staking rewards on their collateral
     *      - Liquidations can properly unstake collateral when needed
     *
     *      Validation process:
     *      1. Casts the strategy address to MockSmartChefStrategy
     *      2. Checks that strategy.stakedToken() equals params.collateral
     *      3. Calls parent initialization if validation passes
     *
     *      Reverts if:
     *      - Strategy's staked token doesn't match collateral token
     *      - Any parent initialization requirements are not met
     */
    function initialize(InitParams calldata params) public payable override initializer {
        MockSmartChefStrategy s = MockSmartChefStrategy(address(params.strategy));
        require(address(s.stakedToken()) == address(params.collateral), "stakedToken != collateral");

        super.initialize(params);
    }
}
