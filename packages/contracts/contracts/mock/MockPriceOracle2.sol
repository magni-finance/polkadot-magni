// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "../interfaces/IOracle.sol";
import "./MockPriceOracle.sol";

/// @notice Return a price from two oracles (oracle1.price()/oracle2.price())
contract MockPriceOracle2 is IOracle {
    string private _name;
    string private _symbol;

    MockPriceOracle private _oracle1;
    MockPriceOracle private _oracle2;

    uint256 private _PRECISION1; // precision or oracle1's token
    uint256 private _PRECISION2; // precision or oracle2's token

    uint256 internal constant EXCHANGE_RATE_PRECISION = 1e18;

    address constant SENTINEL = address(1); // if oracle is sentinel, return 1.0

    bool private _multiply;

    constructor(
        string memory _name_,
        string memory _symbol_,
        MockPriceOracle _oracle1_,
        MockPriceOracle _oracle2_,
        uint256 _PRECISION1_,
        uint256 _PRECISION2_,
        bool multiply_
    ) {
        _name = _name_;
        _symbol = _symbol_;
        _oracle1 = _oracle1_;
        _oracle2 = _oracle2_;
        _PRECISION1 = _PRECISION1_;
        _PRECISION2 = _PRECISION2_;
        _multiply = multiply_;
    }

    function _get() internal view returns (uint256) {
        uint256 rate1;
        uint256 rate2;

        if (address(_oracle1) == SENTINEL) {
            rate1 = _PRECISION1;
        } else {
            (, rate1) = _oracle1.get("");
        }

        if (address(_oracle2) == SENTINEL) {
            rate2 = _PRECISION2;
        } else {
            (, rate2) = _oracle2.get("");
        }

        /*
        oracle1 : BTC/USD (precision: 6)
        oracle2 : ETH/USD (precision: 18)

        precision1 : 1e6
        precision2 : 1e18

        BTC/ETH = 95000e6 * precision2 / 3000e18 / precision1
                = 95000e6 * 1e18 / 3000e18 / 1e6
                = 31.6666666667
        */

        if (_multiply) {
            return (rate1 * rate2 * EXCHANGE_RATE_PRECISION) / _PRECISION2 / _PRECISION1;
        } else {
            return (rate1 * _PRECISION2 * EXCHANGE_RATE_PRECISION) / rate2 / _PRECISION1;
        }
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
