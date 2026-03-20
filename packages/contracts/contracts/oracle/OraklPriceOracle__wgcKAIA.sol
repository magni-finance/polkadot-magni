// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IOraklFeedProxy} from "../lib/orakl/IOraklFeedProxy.sol";
import {OraklPriceOracle} from "./OraklPriceOracle.sol";

import {IWGCKLAY} from "../lib/swapscanner/IWGCKLAY.sol";

/// @title Orakl Price Oracle for mToken/wgcKAIA
/// @author Magni Finance
/// @notice A price oracle of wgcKAIA for magni protocol using Orakl as the data source
/// @dev mTokenFeed: BTC/USDT, feed1: KAIA/USDT, feed2: wgcKAIA token (getRatioStakingTokenByNativeToken() for wgcKAIA/KAIA)
/// @dev dir1: DIV, dir2: DIV  (mToken/wgcKAIA = BTC/USDT / (KAIA/USDT * wgcKAIA/KAIA))
contract OraklPriceOracle__wgcKAIA is OraklPriceOracle {
    constructor(ConstructorParams memory params) OraklPriceOracle(params) {
        require(params.feed2 != address(0), "OraklPriceOracle__wgcKAIA: feed2 is required");
    }

    function _get() internal view override returns (uint256) {
        (, int256 mTokenPrice, ) = IOraklFeedProxy(mTokenFeed).latestRoundData();
        require(mTokenPrice > 0, "OraklPriceOracle: mTokenPrice <= 0");

        (, int256 price1, ) = IOraklFeedProxy(feed1).latestRoundData();
        require(price1 > 0, "OraklPriceOracle: price1 <= 0");

        uint256 price = (dir1 == Direction.MUL)
            ? (uint256(mTokenPrice) * PRECISION * uint256(price1)) / PRECISION__feed1
            : (uint256(mTokenPrice) * PRECISION * PRECISION__feed1) / uint256(price1);

        uint256 price2 = IWGCKLAY(payable(feed2)).getWGCKLAYByGCKLAY(1 ether);
        require(price2 > 0, "OraklPriceOracle: price2 <= 0");

        price = (dir2 == Direction.MUL)
            ? (price * uint256(price2)) / PRECISION__feed2
            : (price * PRECISION__feed2) / uint256(price2);

        return price / PRECISION__mTokenFeed;
    }
}
