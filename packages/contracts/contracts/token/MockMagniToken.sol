// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "./MagniToken.sol";

contract MockMagniToken is MagniToken {
    function mintInitialBalance(address to, uint256 amount) external {
        _mint(to, amount);
    }
}
