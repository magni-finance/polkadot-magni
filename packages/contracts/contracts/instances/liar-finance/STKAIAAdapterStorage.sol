// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.23;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ISTKAIAAdapterStorage} from "./ISTKAIAAdapterStorage.sol";

contract STKAIAAdapterStorage is Ownable, ISTKAIAAdapterStorage {
    address private _stakeNode;

    constructor(address initialOwner_, address stakeNode_) Ownable(initialOwner_) {
        _stakeNode = stakeNode_;
    }

    function setStakeNode(address stakeNode_) external override onlyOwner {
        _stakeNode = stakeNode_;
        emit StakeNodeChanged(stakeNode_);
    }

    function getStakeNode() external view override returns (address) {
        return _stakeNode;
    }
}
