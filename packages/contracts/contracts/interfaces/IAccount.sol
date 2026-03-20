// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.0;

import {IAccountFactory} from "./IAccountFactory.sol";

interface IAccount {
    function initialize(address _owner, IAccountFactory _factory) external;

    function upgrade(uint256 version) external;

    function beacon() external view returns (address);

    function version() external view returns (uint256);

    function owner() external view returns (address);

    function factory() external view returns (IAccountFactory);

    function executeByCauldron(
        address _target,
        uint256 _value,
        bytes calldata _data
    ) external payable returns (bytes memory);

    function permitAndExecute(
        // permit params
        address _token,
        uint256 _amount,
        uint256 _deadline,
        uint8 _v,
        bytes32 _r,
        bytes32 _s,
        // execute params
        address _target,
        uint256 _value,
        bytes calldata _data
    ) external payable returns (bytes memory);

    function redeem(
        address _adapter,
        address _collateral,
        uint256 _shares,
        address _recipient,
        address _owner
    ) external returns (uint256 assets);

    error InvalidSignature();
    error NotAllowedFunction(bytes4 sig);
    error InvalidLength();
    error NotSolvent();
}
