// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.0;

import {IRegistry} from "./IRegistry.sol";

interface IAccountFactory {
    function version() external view returns (uint256);

    function accounts(address owner) external view returns (address);

    function accountImplementation(uint256 version) external view returns (address);

    function isAccount(address _account) external view returns (bool);

    function addAccountImplementation(uint256 version, address implementation) external;

    function createAccount() external returns (address);

    function createAccount(address referrer) external returns (address);

    function registry() external view returns (IRegistry);

    event AccountCreated(address indexed accountOwner, address indexed account);
    event ReferralAdded(address indexed referrer, address indexed account, address indexed accountOwner);
    event AccountImplementationAdded(uint256 version, address implementation);
    event VersionUpgraded(uint256 indexed newVersion);
}
