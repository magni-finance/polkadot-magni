// SPDX-License-Identifier: Apache2.0
pragma solidity ^0.8.0;

import "../lib/Structs.sol";

interface IEarn {
    // Address of stCORE contract: STCORE
    function STCORE() external view returns (address);

    // Exchange rate (conversion rate between stCORE and CORE)
    // Exchange rate is calculated and updated at the beginning of each round
    function exchangeRates(uint256 index) external view returns (uint256);

    // Redemption period
    // It takes {lockDay} days for users to get CORE back from Earn after requesting redeem
    function lockDay() external view returns (uint256);

    // Redeem records are saved for each user
    // The records been withdrawn are removed to improve iteration performance
    function redeemRecords(address user, uint256 index) external view returns (RedeemRecord memory);

    // The threshold to tigger rebalance
    function balanceThreshold() external view returns (uint256);

    // Dues protections
    function mintMinLimit() external view returns (uint256);

    function redeemMinLimit() external view returns (uint256);

    function pledgeAgentLimit() external view returns (uint256);

    // Protocol fee percents and fee receiving address
    // Set 0 ~ 1000000
    // 1000000 = 100%
    function protocolFeePoints() external view returns (uint256);

    function protocolFeeReceiver() external view returns (address);

    // The operator address to trigger afterTurnRound() and rebalance methods
    function operator() external view returns (address);

    // roundTag of Core blockchain
    function roundTag() external view returns (uint256);

    // Length limit of RedeemRecord[]
    // A user can keep up to {redeemCountLimit} redeem records
    // This is introduced to avoid gas issue when users withdraw CORE from this contract
    function redeemCountLimit() external view returns (uint256);

    // Query limit of exchangeRates
    // A caller can query at most {exchangeRateQueryLimit} rounds
    function exchangeRateQueryLimit() external view returns (uint256);

    // The amount of CORE which are requested for redumption but not yet undelegated from PledgeAgent
    function toWithdrawAmount() external view returns (uint256);

    /// --- EVENTS --- ///

    // User operations events
    event Mint(address indexed account, uint256 core, uint256 stCore);
    event Delegate(address indexed validator, uint256 amount);
    event UnDelegate(address indexed validator, uint256 amount);
    event Redeem(address indexed account, uint256 stCore, uint256 core, uint256 protocolFee);
    event Withdraw(address indexed account, uint256 amount, uint256 protocolFee);
    event Transfer(address indexed from, address indexed to, uint256 amount);

    // Operator operations events
    event CalculateExchangeRate(uint256 round, uint256 exchangeRate);
    event ReBalance(address indexed from, address indexed to, uint256 amount);

    // Admin operations events
    event UpdateBalanceThreshold(address indexed caller, uint256 balanceThreshold);
    event UpdateMintMinLimit(address indexed caller, uint256 mintMinLimit);
    event UpdateRedeemMinLimit(address indexed caller, uint256 redeemMinLimit);
    event UpdatePledgeAgentLimit(address indexed caller, uint256 pledgeAgentLimit);
    event UpdateLockDay(address indexed caller, uint256 lockDay);
    event UpdateProtocolFeePoints(address indexed caller, uint256 protocolFeePoints);
    event UpdateProtocolFeeReceiver(address indexed caller, address protocolFeeReceiver);
    event UpdateOperator(address indexed caller, address operator);
    event UpdateRedeemCountLimit(address indexed caller, uint256 redeemCountLimit);
    event UpdateExchangeRateQueryLimit(address indexed caller, uint256 exchangeRateQueryLimit);

    /// --- USER INTERACTIONS --- ///

    /**
     * @dev Mint stCORE using CORE.
     * The caller needs to pass in the validator address to delegate to.
     * By doing so Earn treats existing validators/new comers equally.
     */
    function mint(address _validator) external payable;

    /**
     * @dev Redeem stCORE to get back CORE.
     */
    function redeem(uint256 stCore) external;

    /**
     * @dev Withdraw CORE tokens after redemption period.
     */
    function withdraw() external;

    /// --- OPERATOR INTERACTIONS --- ///

    /// --- VIEW METHODS ---///

    /**
     * @dev Returns redemption records based on the given address.
     */
    function getRedeemRecords(address _account) external view returns (RedeemRecord[] memory);

    /**
     * @dev Returns the lock and unlock amount based on the given address.
     */
    function getRedeemAmount(address _account) external view returns (uint256 unlockedAmount, uint256 lockedAmount);

    /**
     * @dev Returns the exchange rate of the last {target} days.
     */
    function getExchangeRates(uint256 target) external view returns (uint256[] memory _exchangeRates);

    /**
     * @dev Returns current latest exchange rate.
     */
    function getCurrentExchangeRate() external view returns (uint256);

    /**
     * @dev Returns the total amount delegated in {PLEDGE_AGENT} for this contract.
     */
    function getTotalDelegateAmount() external view returns (uint256);

    /**
     * @dev Only receive rewards from {PLEDGE_AGENT}.
     */
    receive() external payable;
}
