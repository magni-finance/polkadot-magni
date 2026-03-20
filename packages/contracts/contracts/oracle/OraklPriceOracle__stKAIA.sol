// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IOraklFeedProxy} from "../lib/orakl/IOraklFeedProxy.sol";
import {OraklPriceOracle} from "./OraklPriceOracle.sol";

import {ILiarStakingToken} from "../lib/liar-finance/ILiarStakingToken.sol";

/// @title Orakl Price Oracle for mToken/stKAIA
/// @author Magni Finance
/// @notice A price oracle of stKAIA for magni protocol using Orakl as the data source
/// @dev mTokenFeed: BTC/USDT, feed1: KAIA/USDT, feed2: stKAIA token (getRatioStakingTokenByNativeToken() for stKAIA/KAIA)
/// @dev dir1: DIV, dir2: DIV  (mToken/stKAIA = BTC/USDT / (KAIA/USDT * stKAIA/KAIA))
contract OraklPriceOracle__stKAIA is OraklPriceOracle {
    constructor(ConstructorParams memory params) OraklPriceOracle(params) {
        require(params.feed2 != address(0), "OraklPriceOracle__stKAIA: feed2 is required");
    }

    function _get() internal view override returns (uint256) {
        (, int256 mTokenPrice, ) = IOraklFeedProxy(mTokenFeed).latestRoundData();
        require(mTokenPrice > 0, "OraklPriceOracle: mTokenPrice <= 0");

        (, int256 price1, ) = IOraklFeedProxy(feed1).latestRoundData();
        require(price1 > 0, "OraklPriceOracle: price1 <= 0");

        uint256 price = (dir1 == Direction.MUL)
            ? (uint256(mTokenPrice) * PRECISION * uint256(price1)) / PRECISION__feed1
            : (uint256(mTokenPrice) * PRECISION * PRECISION__feed1) / uint256(price1);

        uint256 price2 = ILiarStakingToken(payable(feed2)).getRatioStakingTokenByNativeToken(1 ether);
        require(price2 > 0, "OraklPriceOracle: price2 <= 0");

        price = (dir2 == Direction.MUL)
            ? (price * uint256(price2)) / PRECISION__feed2
            : (price * PRECISION__feed2) / uint256(price2);

        return price / PRECISION__mTokenFeed;
    }
}
