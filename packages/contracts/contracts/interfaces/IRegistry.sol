// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.0;

import {IAccountFactory} from "../interfaces/IAccountFactory.sol";
import {ICallPolicy} from "../interfaces/ICallPolicy.sol";
import {IMagniToken} from "../interfaces/IMagniToken.sol";

/**
 * @title IRegistry
 * @notice Registry contract is used to manage and provide access to various components of the system,
 *         such as account factory, call policy, cauldrons, and MagniToken.
 */
interface IRegistry {
    function accountFactory() external view returns (IAccountFactory);

    function callPolicy() external view returns (ICallPolicy);

    function isCauldron(address cauldron) external view returns (bool);

    function isAdapter(address adapter) external view returns (bool);

    /**
     * @notice Get the list of cauldrons for a specific strategy or adapter.
     * @param target The address of the strategy or adapter
     * @return An array of cauldron addresses associated with the target
     */
    function getCauldrons(address target) external view returns (address[] memory);

    function updateAdapter(address oldAdapter, address newAdapter) external;

    function adapterToCauldron(address) external view returns (address);

    event CauldronUpdated(address indexed caudron, bool enabled);
}
