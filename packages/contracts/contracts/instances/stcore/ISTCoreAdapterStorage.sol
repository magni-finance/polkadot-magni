// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.23;

interface ISTCoreAdapterStorage {
    event StcoreMintValidatorChanged(address indexed newValidator);

    function setStcoreMintValidator(address stcoreMintValidator_) external;

    function getStcoreMintValidator() external view returns (address);
}
