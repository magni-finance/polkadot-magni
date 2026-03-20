// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "../interfaces/IOracle.sol";

contract MockPriceOracle is IOracle {
    uint256 private _rate;

    string private _name;
    string private _symbol;

    constructor(string memory _name_, string memory _symbol_, uint256 _rate_) {
        _name = _name_;
        _symbol = _symbol_;
        _rate = _rate_;
    }

    function _get() internal view returns (uint256) {
        return _rate;
    }

    function set(uint256 v) external {
        _rate = v;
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
    function name(bytes calldata) public view override returns (string memory) {
        return _name;
    }

    /// @inheritdoc IOracle
    function symbol(bytes calldata) public view override returns (string memory) {
        return _symbol;
    }
}
