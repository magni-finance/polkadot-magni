// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "../../interfaces/IOracle.sol";

import "../../lib/coredao/interfaces/ISTCore.sol";
import "../../lib/coredao/interfaces/IEarn.sol";

contract STCorePriceOracle is IOracle {
    ISTCore public immutable stCORE;
    IEarn public immutable earn;

    string internal constant _name = "stCORE/CORE";
    string internal constant _symbol = "stCORE/CORE";

    uint256 internal constant EXCHANGE_RATE_PRECISION = 1e6;
    uint256 internal constant PRICE_PRECISION = 1e18;

    constructor(ISTCore _stCORE) {
        stCORE = _stCORE;
        earn = IEarn(payable(_stCORE.earn()));
    }

    function _get() internal view returns (uint256) {
        uint256 exchangeRate = earn.getCurrentExchangeRate(); // stCORE to CORE exchange rate in 1e6
        return (exchangeRate * PRICE_PRECISION) / EXCHANGE_RATE_PRECISION; // in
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
