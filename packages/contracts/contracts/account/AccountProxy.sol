// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.23;

import {AccountConstant} from "./AccountConstant.sol";
import {Proxy} from "@openzeppelin/contracts/proxy/Proxy.sol";
import {StorageSlot} from "@openzeppelin/contracts/utils/StorageSlot.sol";

interface IBeacon {
    function accountImplementation(uint256 version) external view returns (address);
}

contract AccountProxy is AccountConstant, Proxy {
    constructor(address beacon, uint256 version) {
        require(beacon != address(0), "beacon: zero");
        require(version != 0, "version: zero");

        StorageSlot.getAddressSlot(BEACON_SLOT).value = beacon;
        StorageSlot.getUint256Slot(ACCOUNT_VERSION_SLOT).value = version;
    }

    /**
     * @notice Efficient ETH receiver that bypasses the proxy fallback
     * @dev This allows the contract to receive ETH from WETH.withdraw()
     *      which uses transfer() with only 2300 gas
     */
    receive() external payable {
        // Accept ETH without delegation - gas efficient for WETH transfers
    }

    function _implementation() internal view virtual override returns (address) {
        return IBeacon(_getBeacon()).accountImplementation(_getVersion());
    }

    function _getBeacon() internal view returns (address) {
        return StorageSlot.getAddressSlot(BEACON_SLOT).value;
    }

    function _getVersion() internal view returns (uint256) {
        return StorageSlot.getUint256Slot(ACCOUNT_VERSION_SLOT).value;
    }
}
