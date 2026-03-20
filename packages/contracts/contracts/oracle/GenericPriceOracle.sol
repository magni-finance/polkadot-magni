// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

import {IOracle} from "../interfaces/IOracle.sol";

import {IOraklFeedProxy} from "../lib/orakl/IOraklFeedProxy.sol";
import {ILiarStakingToken} from "../lib/liar-finance/ILiarStakingToken.sol";

contract GenericPriceOracle is Ownable, IOracle {
    address public immutable mTokenFeed; // mToken/USD
    address public immutable feed1; // TOKEN/USD or USD/TOKEN
    address public immutable feed2; // Optional Feed

    OracleType public immutable OracleType__mTokenFeed;
    OracleType public immutable OracleType__feed1;
    OracleType public immutable OracleType__feed2;

    uint256 public immutable PRECISION__mTokenFeed;
    uint256 public immutable PRECISION__feed1;
    uint256 public immutable PRECISION__feed2;

    uint256 public immutable PRECISION; // final precision

    string private _name;
    string private _symbol;

    Direction public dir1; // direction between mTokenFeed and feed1
    Direction public dir2; // direction between mTokenFeed and feed2

    enum Direction {
        MUL,
        DIV
    }

    enum OracleType {
        IORACLE, // IOracle.sol
        ORAKL, // Orakl price feed
        ST_KAIA // stKAIA contract
    }

    struct ConstructorParams {
        string name;
        string symbol;
        address mTokenFeed;
        address feed1;
        address feed2;
        OracleType OracleType__mTokenFeed;
        OracleType OracleType__feed1;
        OracleType OracleType__feed2;
        uint256 PRECISION__mTokenFeed;
        uint256 PRECISION__feed1;
        uint256 PRECISION__feed2;
        uint256 PRECISION;
        Direction dir1;
        Direction dir2;
    }

    constructor(ConstructorParams memory params) Ownable(msg.sender) {
        mTokenFeed = params.mTokenFeed;
        feed1 = params.feed1;
        feed2 = params.feed2;
        OracleType__mTokenFeed = params.OracleType__mTokenFeed;
        OracleType__feed1 = params.OracleType__feed1;
        OracleType__feed2 = params.OracleType__feed2;
        PRECISION__mTokenFeed = params.PRECISION__mTokenFeed;
        PRECISION__feed1 = params.PRECISION__feed1;
        PRECISION__feed2 = params.PRECISION__feed2;
        PRECISION = params.PRECISION;
        dir1 = params.dir1;
        dir2 = params.dir2;

        _name = params.name;
        _symbol = params.symbol;
    }

    function _getPrice(address feed, OracleType oracleType) internal view returns (uint256) {
        if (oracleType == OracleType.IORACLE) {
            (bool success, uint256 price) = IOracle(feed).peek("");
            require(success, "GenericPriceOracle: IOracle price fetch failed");
            return price;
        } else if (oracleType == OracleType.ST_KAIA) {
            return ILiarStakingToken(payable(feed)).getRatioStakingTokenByNativeToken(1 ether);
        } else if (oracleType == OracleType.ORAKL) {
            (, int256 price, ) = IOraklFeedProxy(feed).latestRoundData();
            require(price > 0, "GenericPriceOracle: Orakl price <= 0");
            return uint256(price);
        } else {
            revert("GenericPriceOracle: Invalid oracle type");
        }
    }

    function _get() internal view virtual returns (uint256) {
        uint256 mTokenPrice = _getPrice(mTokenFeed, OracleType__mTokenFeed);

        uint256 price1 = _getPrice(feed1, OracleType__feed1);

        uint256 price = (dir1 == Direction.MUL)
            ? (uint256(mTokenPrice) * PRECISION * uint256(price1)) / PRECISION__feed1
            : (uint256(mTokenPrice) * PRECISION * PRECISION__feed1) / uint256(price1);

        if (feed2 != address(0)) {
            uint256 price2 = _getPrice(feed2, OracleType__feed2);
            price = (dir2 == Direction.MUL)
                ? (price * uint256(price2)) / PRECISION__feed2
                : (price * PRECISION__feed2) / uint256(price2);
        }

        return price / PRECISION__mTokenFeed;
    }

    function get(bytes calldata) public view override returns (bool, uint256) {
        return (true, _get());
    }

    // Check the last exchange rate without any state changes
    /// @inheritdoc IOracle
    function peek(bytes calldata) public view override returns (bool, uint256) {
        return (true, _get());
    }

    // Check the current spot exchange rate without any state changes
    /// @inheritdoc IOracle
    function peekSpot(bytes calldata data) external view override returns (uint256 rate) {
        (, rate) = peek(data);
    }

    /// @inheritdoc IOracle
    function name(bytes calldata) public view override returns (string memory) {
        return _name;
    }

    /// @inheritdoc IOracle
    function symbol(bytes calldata) public view override returns (string memory) {
        return _symbol;
    }
}
