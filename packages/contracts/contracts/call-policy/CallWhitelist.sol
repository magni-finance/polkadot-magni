// SPDX-License-Identifier: MIT

pragma solidity ^0.8.20;

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

import {ICallPolicy} from "../interfaces/ICallPolicy.sol";
import {IRegistry} from "../interfaces/IRegistry.sol";

contract CallWhitelist is Initializable, OwnableUpgradeable, ICallPolicy {
    IRegistry public registry;

    mapping(address => mapping(bytes4 => AllowedTypes)) public _whitelisted;

    event Whitelisted(address target, bytes4 selector, AllowedTypes value);

    constructor() {
        _disableInitializers();
    }

    function initialize(IRegistry _registry, address _owner) public initializer {
        __Ownable_init(_owner);
        registry = _registry;
    }

    function setWhitelisted(address target, bytes4 selector, AllowedTypes value) public onlyOwner {
        _setWhitelisted(target, selector, value);
    }

    function setWhitelistedArray(address target, bytes4[] calldata selectors, AllowedTypes value) public onlyOwner {
        for (uint256 i = 0; i < selectors.length; i++) {
            _setWhitelisted(target, selectors[i], value);
        }
    }

    function _setWhitelisted(address target, bytes4 selector, AllowedTypes value) internal {
        _whitelisted[target][selector] = value;
        emit Whitelisted(target, selector, value);
    }

    function isAllowed(
        address target,
        bytes4 selector
    ) external view returns (address[] memory cauldrons, AllowedTypes allowed) {
        cauldrons = registry.getCauldrons(target);
        allowed = _whitelisted[target][selector];
    }
}
