// SPDX-License-Identifier: MIT

pragma solidity ^0.8.0;

interface ICallPolicy {
    enum AllowedTypes {
        NONE, // cannot execute
        CHECK_SOLVENCY, // should check solvency after execution
        NO_CHECK // no need to check anything
    }

    /// @notice Check if call to target with selector is allowed
    /// @param target msg.to
    /// @param selector msg.sig
    /// @return cauldron Related Cauldron contract if `target` is the strategy. Otherwise, address(0)
    /// @return allowed AllowedTypes for the [target, selector] tuple
    function isAllowed(
        address target,
        bytes4 selector
    ) external view returns (address[] memory cauldron, AllowedTypes allowed);
}
