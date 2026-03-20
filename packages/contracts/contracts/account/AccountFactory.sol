// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.23;

import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";

import {Address} from "@openzeppelin/contracts/utils/Address.sol";

import {IGeneralErrors} from "../interfaces/IGeneralErrors.sol";
import {IAccountFactory} from "../interfaces/IAccountFactory.sol";
import {IAccount} from "../interfaces/IAccount.sol";
import {AccountProxy} from "./AccountProxy.sol";

import {IRegistry} from "../interfaces/IRegistry.sol";

contract AccountFactory is IAccountFactory, OwnableUpgradeable, UUPSUpgradeable {
    uint256 internal _version;

    // owner => account
    mapping(address => address) public override accounts;

    IRegistry public override registry;

    // referrer => referred accounts
    mapping(address => address[]) public referrers;

    bytes32[46] private __gap; // reserve space to migrate with existing account factory

    // version => implementation
    mapping(uint256 => address) public accountImplementation;

    constructor() {
        _disableInitializers();
    }

    function version() external view override returns (uint256) {
        return _version;
    }

    function initialize(address _accountImplementation, IRegistry _registry) external virtual initializer {
        _version = 1;

        accountImplementation[_version] = _accountImplementation;
        registry = _registry;

        __Ownable_init(msg.sender);
        __UUPSUpgradeable_init();
    }

    /// @notice Checks if the given address is a valid account created by this factory
    function isAccount(address _account) public view override returns (bool) {
        // Check if the address is a contract
        if (_account.code.length == 0) return false;

        try IAccount(_account).owner() returns (address accountOwner) {
            return _account == accounts[accountOwner];
        } catch {
            return false;
        }
    }

    function addAccountImplementation(uint256 _newVersion, address _implementation) external override onlyOwner {
        if (_implementation == address(0)) revert IGeneralErrors.ZeroValue();
        if (accountImplementation[_newVersion] != address(0)) revert IGeneralErrors.AlreadyExists();
        if (_version >= _newVersion) revert IGeneralErrors.WrongOrder();

        _version = _newVersion;
        accountImplementation[_newVersion] = _implementation;
        emit AccountImplementationAdded(_newVersion, _implementation);
    }

    function createAccount() external override returns (address account) {
        if (accounts[msg.sender] != address(0)) revert IGeneralErrors.AlreadyExists();
        account = _createAccount(msg.sender);
        accounts[msg.sender] = account;
        emit AccountCreated(msg.sender, account);
    }

    function createAccount(address referrer) external override returns (address account) {
        if (accounts[msg.sender] != address(0)) revert IGeneralErrors.AlreadyExists();
        account = _createAccount(msg.sender);
        accounts[msg.sender] = account;
        referrers[referrer].push(account);
        emit AccountCreated(msg.sender, account);
        emit ReferralAdded(referrer, account, msg.sender);
    }

    function upgradeVersion(uint256 newVersion) external onlyOwner {
        if (newVersion == 0) revert IGeneralErrors.ZeroValue();
        _version = newVersion;
        emit VersionUpgraded(newVersion);
    }

    function _createAccount(address accountOwner) private returns (address) {
        AccountProxy accountProxy = new AccountProxy(address(this), _version);
        IAccount(address(accountProxy)).initialize(accountOwner, (this));
        return address(accountProxy);
    }

    function _authorizeUpgrade(address newImplementation) internal override onlyOwner {}

    function getReferredAccountsCount(address referrer) external view returns (uint256) {
        return referrers[referrer].length;
    }

    function getReferredAccounts(
        address referrer,
        uint256 startIndex,
        uint256 endIndex
    ) external view returns (address[] memory) {
        if (startIndex >= endIndex) revert IGeneralErrors.WrongOrder();

        address[] storage referred = referrers[referrer];

        if (endIndex > referred.length) endIndex = referred.length - 1;
        uint256 length = endIndex - startIndex;

        address[] memory result = new address[](length);
        for (uint256 i = 0; i < length; i++) {
            result[i] = referred[startIndex + i];
        }
        return result;
    }
}
