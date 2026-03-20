// SPDX-License-Identifier: UNLICENSED

pragma solidity >=0.8.0;

import "@openzeppelin/contracts/interfaces/IERC4626.sol";

import "../../cauldrons/Cauldron.sol";

/**
 * @title ERC4626Cauldron
 * @author Magni Finance
 * @notice Specialized Cauldron implementation for ERC4626-compliant vault strategies
 * @dev This Cauldron variant is designed specifically to work with ERC4626 vaults,
 *      which are tokenized vault standards that allow for yield-bearing collateral.
 *
 *      Key features:
 *      - Integrates with any ERC4626-compliant vault as a yield strategy
 *      - Ensures the vault's underlying asset matches the Cauldron's collateral token
 *      - Enables borrowers to earn yield on their collateral while borrowing mToken
 *      - Supports standard Cauldron operations (borrow, repay, liquidate) with yield accrual
 *
 *      The ERC4626 standard provides:
 *      - Standardized deposit/withdraw mechanics
 *      - Built-in share-to-asset conversion rates
 *      - Automatic yield distribution to depositors
 *
 *      Security considerations:
 *      - Validates that the strategy's asset matches the expected collateral
 *      - Inherits all security features from the base Cauldron contract
 *      - Requires proper adapter configuration for vault interactions
 */
contract ERC4626Cauldron is Cauldron {
    /**
     * @notice Creates the ERC4626Cauldron master contract
     * @param mToken_ The MagniToken contract address
     * @dev This constructor is only called once for the master contract.
     *      All subsequent instances are created as clones and initialized separately.
     *      The initializers are disabled to prevent the master contract from being initialized.
     */
    constructor(IMagniToken mToken_) Cauldron(mToken_) {
        _disableInitializers();
    }

    /**
     * @notice Initializes a cloned ERC4626Cauldron instance with specific parameters
     * @param params The initialization parameters containing:
     *        - owner: The owner address for the Cauldron
     *        - collateral: The collateral token address
     *        - strategy: The ERC4626 vault address
     *        - registry: The protocol registry address
     *        - adapter: The adapter contract for strategy interaction
     *        - feeTo: Address to receive protocol fees
     *        - oracle: Price oracle contract address
     *        - oracleData: Additional data for oracle configuration
     *        - INTEREST_PER_SECOND: Interest rate configuration
     *        - LIQUIDATION_MULTIPLIER: Liquidation bonus percentage
     *        - COLLATERIZATION_RATE: Minimum collateralization ratio
     *        - BORROW_OPENING_FEE: One-time fee for opening a borrow position
     * @dev This function performs critical validation to ensure the ERC4626 vault's
     *      underlying asset matches the Cauldron's collateral token. This prevents
     *      misconfiguration that could lead to accounting errors or security issues.
     *
     *      The validation ensures:
     *      - The strategy is a valid ERC4626 vault
     *      - The vault accepts the same asset as the Cauldron's collateral
     *      - All parameters are properly configured before initialization
     *
     *      Reverts if the strategy's asset doesn't match the collateral token.
     */
    function initialize(InitParams calldata params) public payable override initializer {
        IERC4626 s = IERC4626(address(params.strategy));

        // Critical validation: Ensure the ERC4626 vault's underlying asset
        // matches the Cauldron's collateral token to maintain accounting integrity
        require(s.asset() == address(params.collateral), "asset != collateral");

        // Initialize the base Cauldron with all standard parameters
        super.initialize(params);
    }
}
