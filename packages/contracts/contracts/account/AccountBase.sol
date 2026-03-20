// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.23;

import {IAccountFactory} from "../interfaces/IAccountFactory.sol";

import {AccountStorage} from "./AccountStorage.sol";
import {IAccount} from "../interfaces/IAccount.sol";

contract AccountBase is AccountStorage {
    constructor(address _weth) AccountStorage(_weth) {}

    modifier onlyOwner() {
        require(msg.sender == _owner, "Account: not owner");
        _;
    }

    modifier onlyCauldron(address _cauldron) {
        require(_factory.registry().isCauldron(_cauldron), "Account: not cauldron");
        _;
    }

    modifier onlyOwnerOrCauldron() {
        require(msg.sender == _owner || _factory.registry().isCauldron(msg.sender), "Account: not owner or cauldron");
        _;
    }

    modifier onlyAdapter(address _adapter) {
        require(_factory.registry().isAdapter(_adapter), "Account: not adapter");
        _;
    }

    modifier nonReentrant() {
        require(!_locked, "Account: reentrant call");
        _locked = true;
        _;
        _locked = false;
    }
}
