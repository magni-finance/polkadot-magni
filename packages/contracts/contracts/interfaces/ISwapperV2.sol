// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

interface ISwapperV2 {
    function swap(
        address fromToken,
        address toToken,
        address recipient,
        uint256 amountToMin,
        uint256 amountFrom,
        bytes calldata data
    ) external returns (uint256 extraAmount, uint256 amountReturned);
}
