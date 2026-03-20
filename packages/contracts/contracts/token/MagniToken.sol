// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import {ERC20Upgradeable} from "@openzeppelin/contracts-upgradeable/token/ERC20/ERC20Upgradeable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

import {IRegistry} from "../interfaces/IRegistry.sol";
import {IMagniToken} from "../interfaces/IMagniToken.sol";

contract MagniToken is IMagniToken, OwnableUpgradeable, ERC20Upgradeable {
    uint8 private _decimals;

    IRegistry public registry;

    modifier onlyCauldron() {
        require(registry.isCauldron(msg.sender), "MagniToken: onlyCauldron");
        _;
    }

    constructor() {
        _disableInitializers();
    }

    function initialize(
        IRegistry _registry,
        string memory __name,
        string memory __symbol,
        uint8 __decimals
    ) external initializer {
        __Ownable_init(address(_registry));
        __ERC20_init(__name, __symbol);

        registry = _registry;
        _decimals = __decimals;
    }

    function decimals() public view override returns (uint8) {
        return _decimals;
    }

    function mint(address to, uint256 amount) external override onlyCauldron {
        _mint(to, amount);
    }

    function burn(uint256 amount) external override {
        _burn(msg.sender, amount);
    }

    function burnFrom(address from, uint256 amount) external override {
        if (from != msg.sender) {
            _spendAllowance(from, msg.sender, amount);
        }
        _burn(from, amount);
    }
}
