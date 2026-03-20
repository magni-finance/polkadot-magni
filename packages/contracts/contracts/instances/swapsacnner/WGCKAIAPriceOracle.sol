// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "../../interfaces/IOracle.sol";

import "../../lib/swapscanner/IWGCKLAY.sol";

contract WGCKAIAPriceOracle is IOracle {
    IWGCKLAY public immutable wgcKAIA;

    // gcKAIA/KAIA = 1.0
    string internal constant _name = "wgcKAIA/KAIA";
    string internal constant _symbol = "wgcKAIA/KAIA";

    uint256 internal constant PRICE_PRECISION = 1e18;

    constructor(IWGCKLAY _wgcKAIA) {
        wgcKAIA = _wgcKAIA;
    }

    function _get() internal view returns (uint256) {
        return wgcKAIA.getWGCKLAYByGCKLAY(1 ether); // 1e18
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
