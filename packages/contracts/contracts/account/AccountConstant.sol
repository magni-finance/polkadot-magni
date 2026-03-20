// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.23;

contract AccountConstant {
    bytes32 internal constant BEACON_SLOT = bytes32(uint256(keccak256("dvx.beacon")) - 1);
    bytes32 internal constant ACCOUNT_VERSION_SLOT = bytes32(uint256(keccak256("dvx.account.version")) - 1);
}
