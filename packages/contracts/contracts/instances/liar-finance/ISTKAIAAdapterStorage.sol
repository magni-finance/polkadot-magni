// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.23;

interface ISTKAIAAdapterStorage {
    event StakeNodeChanged(address indexed newStakeNode);

    function setStakeNode(address stakeNode_) external;

    function getStakeNode() external view returns (address);
}
