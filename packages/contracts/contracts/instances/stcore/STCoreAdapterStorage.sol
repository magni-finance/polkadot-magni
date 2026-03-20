// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.23;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ISTCoreAdapterStorage} from "./ISTCoreAdapterStorage.sol";

contract STCoreAdapterStorage is Ownable, ISTCoreAdapterStorage {
    address private _stcoreMintValidator;

    constructor(address initialOwner_, address stcoreMintValidator_) Ownable(initialOwner_) {
        _stcoreMintValidator = stcoreMintValidator_;
    }

    function setStcoreMintValidator(address stcoreMintValidator_) external override onlyOwner {
        _stcoreMintValidator = stcoreMintValidator_;
        emit StcoreMintValidatorChanged(stcoreMintValidator_);
    }

    function getStcoreMintValidator() external view override returns (address) {
        return _stcoreMintValidator;
    }
}
