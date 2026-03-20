// SPDX-License-Identifier: UNLICENSED
pragma solidity >=0.8.0;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

import {RebaseLibrary, Rebase} from "@boringcrypto/boring-solidity/contracts/libraries/BoringRebase.sol";

import {IAccount} from "../interfaces/IAccount.sol";
import {ICauldron} from "../interfaces/ICauldron.sol";
import {IRegistry} from "../interfaces/IRegistry.sol";
import {IStrategy} from "../interfaces/IStrategy.sol";
import {IAdapter} from "../interfaces/IAdapter.sol";
import {IOracle} from "../interfaces/IOracle.sol";
import {IMagniToken} from "../interfaces/IMagniToken.sol";

abstract contract CauldronBase is ICauldron {
    // Immutables
    IMagniToken public immutable mToken;

    // Per proxy variables
    IERC20 public override collateral;
    IStrategy public override strategy;
    IRegistry public override registry;
    IAdapter public override adapter;
    address public feeTo;
    IOracle public override oracle;
    bytes public oracleData;

    struct BorrowCap {
        uint128 total;
        uint128 borrowPartPerAddress;
    }

    BorrowCap public borrowLimit;

    // Total amounts
    uint256 public totalCollateralShare; // Total collateral supplied
    Rebase public totalBorrow; // elastic = Total token amount to be repayed by borrowers, base = Total parts of the debt held by borrowers

    // User balances
    mapping(address => uint256) public userBorrowPart;

    // Callee restrictions
    mapping(address => bool) public blacklistedCallees;

    /// @notice Exchange and interest rate tracking.
    /// This is 'cached' here because calls to Oracles can be very expensive.
    uint256 public exchangeRate;

    struct AccrueInfo {
        uint64 lastAccrued;
        uint128 feesEarned;
        uint64 INTEREST_PER_SECOND;
    }

    AccrueInfo public accrueInfo;

    uint64 internal constant ONE_PERCENT_RATE = 317097920;

    // Settings
    uint256 public COLLATERIZATION_RATE;
    uint256 internal constant COLLATERIZATION_RATE_PRECISION = 1e5; // Must be less than EXCHANGE_RATE_PRECISION (due to optimization in math)

    uint256 internal constant EXCHANGE_RATE_PRECISION = 1e18;

    uint256 public LIQUIDATION_MULTIPLIER;
    uint256 internal constant LIQUIDATION_MULTIPLIER_PRECISION = 1e5;

    uint256 public BORROW_OPENING_FEE;
    uint256 internal constant BORROW_OPENING_FEE_PRECISION = 1e5;

    uint256 internal constant DISTRIBUTION_PART = 10;
    uint256 internal constant DISTRIBUTION_PRECISION = 100;

    bytes32[500] private __gap;

    /**
     * @notice redeem account's share and transfer assets to cauldron
     * @param account Account to redeem share from
     * @param shares Amount of shares to redeem
     * @return assets Amount of assets redeemed
     */
    function _redeem(IAccount account, uint256 shares) internal returns (uint256 assets) {
        // bytes memory data = abi.encodeWithSelector(IAdapter.redeem.selector, shares, address(this), address(account));
        // bytes memory returnData = account.executeByCauldron(address(adapter), 0, data);
        // assets = abi.decode(returnData, (uint256));

        assets = account.redeem(address(adapter), address(collateral), shares, address(this), address(account));
    }
}
