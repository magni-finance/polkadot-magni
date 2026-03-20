// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

import {IOraklFeedProxy} from "../lib/orakl/IOraklFeedProxy.sol";
import {IOracle} from "../interfaces/IOracle.sol";

/// @title Orakl Price Oracle
/// @author Magni Finance
/// @notice A price oracle for magni protocol using Orakl as the data source
contract OraklPriceOracle is Ownable, IOracle {
    address public immutable mTokenFeed; // mToken/USD
    address public immutable feed1; // TOKEN/USD or USD/TOKEN
    address public immutable feed2; // Optional Feed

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

    struct ConstructorParams {
        string name;
        string symbol;
        address mTokenFeed;
        address feed1;
        address feed2;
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
        PRECISION__mTokenFeed = params.PRECISION__mTokenFeed;
        PRECISION__feed1 = params.PRECISION__feed1;
        PRECISION__feed2 = params.PRECISION__feed2;
        PRECISION = params.PRECISION;
        dir1 = params.dir1;
        dir2 = params.dir2;

        _name = params.name;
        _symbol = params.symbol;
    }

    function _get() internal view virtual returns (uint256) {
        (, int256 mTokenPrice, ) = IOraklFeedProxy(mTokenFeed).latestRoundData();
        require(mTokenPrice > 0, "OraklPriceOracle: mTokenPrice <= 0");

        (, int256 price1, ) = IOraklFeedProxy(feed1).latestRoundData();
        require(price1 > 0, "OraklPriceOracle: price1 <= 0");

        uint256 price = (dir1 == Direction.MUL)
            ? (uint256(mTokenPrice) * PRECISION * uint256(price1)) / PRECISION__feed1
            : (uint256(mTokenPrice) * PRECISION * PRECISION__feed1) / uint256(price1);

        if (feed2 != address(0)) {
            (, int256 price2, ) = IOraklFeedProxy(feed2).latestRoundData();
            require(price2 > 0, "OraklPriceOracle: price2 <= 0");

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
