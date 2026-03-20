// https://github.com/coredao-org/Earn/blob/main/brownie/contracts/test/EarnMock.sol

pragma solidity ^0.8.0;

import {IEarnErrors} from "./interfaces/IErrors.sol";
import "./interfaces/ISTCore.sol";
import "./lib/Structs.sol";

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Address.sol";

contract MockEarn {
    using Address for address payable;

    uint256 private constant RATE_BASE = 1000000;
    uint256 public constant DAY_INTERVAL = 86400;

    uint256 public mintMinLimit = 1 ether;
    uint256 public redeemMinLimit = 1 ether;

    address public STCORE;

    uint256[] public exchangeRates;
    uint256 public redeemCountLimit = 100;
    mapping(address => RedeemRecord[]) public redeemRecords;

    uint256 public lockDay = 7;
    uint256 public protocolFeePoints = 0;
    uint256 public toWithdrawAmount;

    address public protocolFeeReceiver = 0xdDEAfaD8F97F6C05807bb2955B81E6b2bF4B399A;

    event Mint(address indexed account, uint256 core, uint256 stCore);
    event Redeem(address indexed account, uint256 stCore, uint256 core, uint256 protocolFee);
    event Withdraw(address indexed account, uint256 amount, uint256 protocolFee);

    constructor() {}

    function initialize(address STCORE_, uint256 exchangeRate_) external {
        if (STCORE == address(0)) STCORE = STCORE_;
        if (exchangeRates.length == 0) exchangeRates.push(exchangeRate_);
    }

    function setExchangeRate(uint256 exchangeRate_) external {
        exchangeRates.push(exchangeRate_);
    }

    /**
     * @dev Mint stCORE using CORE.
     * The caller needs to pass in the validator address to delegate to.
     * By doing so Earn treats existing validators/new comers equally.
     */
    function mint(address) external payable {
        address account = msg.sender;
        uint256 amount = msg.value;

        // dues protection
        if (amount < mintMinLimit) {
            revert IEarnErrors.EarnMintAmountTooSmall(account, amount);
        }

        // Mint stCORE and send to users
        uint256 stCore = _exchangeSTCore(amount);
        ISTCore(STCORE).mint(account, stCore);

        emit Mint(account, amount, stCore);
    }

    // mock mint function for testing
    function mint(address account, uint256 amount) external {
        ISTCore(STCORE).mint(account, amount);
    }

    function mintMany(address[] calldata accounts, uint256 amount) external {
        for (uint256 i = 0; i < accounts.length; i++) {
            ISTCore(STCORE).mint(accounts[i], amount);
        }
    }

    /**
     * @dev Redeem stCORE to get back CORE.
     */
    function redeem(uint256 stCore) external {
        address account = msg.sender;
        RedeemRecord[] storage records = redeemRecords[account];

        if (records.length >= redeemCountLimit) {
            revert IEarnErrors.EarnRedeemCountOverLimit(account, records.length, redeemCountLimit);
        }

        // Dues protection
        if (stCore < redeemMinLimit) {
            revert IEarnErrors.EarnSTCoreTooSmall(account, stCore);
        }

        uint256 core = _exchangeCore(stCore);

        // Burn stCORE
        ISTCore(STCORE).burn(account, stCore);

        // Calculate protocol fee
        uint256 protocolFee = (core * protocolFeePoints) / RATE_BASE;

        // Update redeem records
        uint256 redeemAmount = core - protocolFee;
        RedeemRecord memory redeemRecord = RedeemRecord({
            redeemTime: block.timestamp,
            unlockTime: block.timestamp + DAY_INTERVAL * lockDay,
            amount: redeemAmount,
            stCore: stCore,
            protocolFee: protocolFee
        });
        records.push(redeemRecord);

        toWithdrawAmount += core;

        emit Redeem(account, stCore, redeemAmount, protocolFee);
    }

    /**
     * @dev Withdraw CORE tokens after redemption period.
     */
    function withdraw() external {
        address account = msg.sender;

        // Find user redeem records
        RedeemRecord[] storage records = redeemRecords[account];
        if (records.length == 0) {
            revert IEarnErrors.EarnEmptyRedeemRecord();
        }

        uint256 accountAmount = 0;
        uint256 protocolFeeAmount = 0;
        for (uint256 i = records.length; i != 0; i--) {
            RedeemRecord memory record = records[i - 1];
            if (record.unlockTime < block.timestamp) {
                accountAmount += record.amount;
                protocolFeeAmount += record.protocolFee;
                if (i != records.length) {
                    records[i - 1] = records[records.length - 1];
                }
                records.pop();
            }
        }

        // No eligible records found
        if (accountAmount == 0) {
            revert IEarnErrors.EarnRedeemRecordNotFound(account);
        }

        // Amount of CORE to undelegate
        uint256 totalAmount = accountAmount + protocolFeeAmount;

        // Transfer CORE to user
        payable(account).sendValue(accountAmount);

        // Transfer CORE to protocol fee receiver
        if (protocolFeeAmount != 0) {
            payable(protocolFeeReceiver).sendValue(protocolFeeAmount);
        }

        // Update toWithdrawAmount
        toWithdrawAmount -= totalAmount;

        emit Withdraw(account, accountAmount, protocolFeeAmount);
    }

    /**
     * @dev Returns current latest exchange rate.
     */
    function getCurrentExchangeRate() external view returns (uint256) {
        return exchangeRates[exchangeRates.length - 1];
    }

    /**
     * @dev Exchanges core to stCore.
     */
    function _exchangeSTCore(uint256 core) private view returns (uint256) {
        return (core * RATE_BASE) / exchangeRates[exchangeRates.length - 1];
    }

    /**
     * @dev Exchanges stCore to core.
     */
    function _exchangeCore(uint256 stCore) private view returns (uint256) {
        return (stCore * exchangeRates[exchangeRates.length - 1]) / RATE_BASE;
    }
}
