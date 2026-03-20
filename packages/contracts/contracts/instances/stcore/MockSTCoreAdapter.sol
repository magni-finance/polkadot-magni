// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.23;

import "./STCoreAdapter.sol";
import "../../mock/MockERC20.sol";

/// @notice Mock deposit function not to unwrap WCORE to native token for earn.mint(address)
contract MockSTCoreAdapter is STCoreAdapter {
    using SafeERC20 for IERC20;

    constructor(
        address weth_,
        ISTCore stcore_,
        IEarn earn_,
        ISTCoreAdapterStorage adapterStorage_
    ) STCoreAdapter(weth_, stcore_, earn_, adapterStorage_) {}

    function deposit(
        address collateral_,
        uint256 assets_,
        address receiver_,
        bool pull_
    ) external override returns (uint256 shares) {
        require(receiver_ == address(this), "receiver_ != this");

        if (collateral_ == address(stcore)) {
            shares = assets_;
            if (pull_) {
                IERC20(stcore).safeTransferFrom(msg.sender, address(this), assets_);
            }
        } else if (collateral_ == weth) {
            shares = convertToShares(collateral_, assets_);
            if (pull_) {
                IERC20(weth).safeTransferFrom(msg.sender, address(this), assets_);
            }

            // original code: unwrap WCORE and mint stCORE with msg.value
            // IWETH(weth).withdraw(assets_);
            // earn.mint{value: assets_}(adapterStorage.getStcoreMintValidator());

            // mock code: just mint stCORE directly
            // This only works with mock earn because it has a mint(address,uint256) function.
            MockERC20(payable(earn)).mint(address(this), shares);
        } else {
            revert("Invalid collateral");
        }
    }
}
