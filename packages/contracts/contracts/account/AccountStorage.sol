// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.23;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

import {IWETH} from "../interfaces/IWETH.sol";

import {IAccountFactory} from "../interfaces/IAccountFactory.sol";

abstract contract AccountStorage {
    address internal immutable weth;

    constructor(address _weth) {
        weth = _weth;
    }

    bool internal _locked;
    bool internal __intitalized__deprecated;

    address internal _owner;

    bytes32[49] private __gap; // reserve space to migrate with existing account

    IAccountFactory internal _factory;

    bytes32[49] private __gap_2; // reserve space for inheritance

    bytes32[1000] private __gap_3; // random gap offset
}
