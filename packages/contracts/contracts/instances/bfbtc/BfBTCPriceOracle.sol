// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "../../interfaces/IOracle.sol";

import "../../lib/bitfi/IBfbtc.sol";

// BTC/BfBTC price oracle
contract BfBTCPriceOracle is IOracle {
    IBfbtc public immutable bfbtc;

    string internal constant _name = "BTC/BfBTC";
    string internal constant _symbol = "BTC/BfBTC";

    uint256 internal constant PRICE_PRECISION = 1e18;

    constructor(IBfbtc _btbtc) {
        bfbtc = _btbtc;
    }

    function _get() internal view returns (uint256) {
        uint256 ratio = bfbtc.currentRatio(); // 1e8 (e.g., 0.9578e8)
        return ratio * 1e10; // 1e18
    }

    // Get the latest exchange rate
    /// @inheritdoc IOracle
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
    function name(bytes calldata) public pure override returns (string memory) {
        return _name;
    }

    /// @inheritdoc IOracle
    function symbol(bytes calldata) public pure override returns (string memory) {
        return _symbol;
    }
}
