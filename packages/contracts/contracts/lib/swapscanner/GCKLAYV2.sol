// 0.8.18+commit.87f61d96

// Copyright 2022 The klaytn Authors
// This file is part of the klaytn library.
//
// The klaytn library is free software: you can redistribute it and/or modify
// it under the terms of the GNU Lesser General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// The klaytn library is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
// GNU Lesser General Public License for more details.
//
// You should have received a copy of the GNU Lesser General Public License
// along with the klaytn library. If not, see <http://www.gnu.org/licenses/>.

pragma solidity ^0.8.0;

interface ICnStakingV2 {
    // Initialization
    event DeployContract(
        string contractType,
        address contractValidator,
        address nodeId,
        address rewardAddress,
        address[] cnAdminList,
        uint256 requirement,
        uint256[] unlockTime,
        uint256[] unlockAmount
    );
    event ReviewInitialConditions(address indexed from);
    event CompleteReviewInitialConditions();
    event DepositLockupStakingAndInit(address from, uint256 value);

    // Multisig operation in general
    event SubmitRequest(
        uint256 indexed id,
        address indexed from,
        Functions functionId,
        bytes32 firstArg,
        bytes32 secondArg,
        bytes32 thirdArg
    );
    event ConfirmRequest(
        uint256 indexed id,
        address indexed from,
        Functions functionId,
        bytes32 firstArg,
        bytes32 secondArg,
        bytes32 thirdArg,
        address[] confirmers
    );
    event RevokeConfirmation(
        uint256 indexed id,
        address indexed from,
        Functions functionId,
        bytes32 firstArg,
        bytes32 secondArg,
        bytes32 thirdArg,
        address[] confirmers
    );
    event CancelRequest(
        uint256 indexed id,
        address indexed from,
        Functions functionId,
        bytes32 firstArg,
        bytes32 secondArg,
        bytes32 thirdArg
    );
    event ExecuteRequestSuccess(
        uint256 indexed id,
        address indexed from,
        Functions functionId,
        bytes32 firstArg,
        bytes32 secondArg,
        bytes32 thirdArg
    );
    event ExecuteRequestFailure(
        uint256 indexed id,
        address indexed from,
        Functions functionId,
        bytes32 firstArg,
        bytes32 secondArg,
        bytes32 thirdArg
    );
    event ClearRequest();

    // Specific multisig operations
    event AddAdmin(address indexed admin);
    event DeleteAdmin(address indexed admin);
    event UpdateRequirement(uint256 requirement);
    event WithdrawLockupStaking(address indexed to, uint256 value);
    event ApproveStakingWithdrawal(uint256 approvedWithdrawalId, address to, uint256 value, uint256 withdrawableFrom);
    event CancelApprovedStakingWithdrawal(uint256 approvedWithdrawalId, address to, uint256 value);
    event UpdateRewardAddress(address rewardAddress);
    event UpdateStakingTracker(address stakingTracker);
    event UpdateVoterAddress(address voterAddress);
    event UpdateGCId(uint256 gcId);

    // Public functions
    event StakeKlay(address from, uint256 value);
    event WithdrawApprovedStaking(uint256 approvedWithdrawalId, address to, uint256 value);
    event AcceptRewardAddress(address rewardAddress);

    // Emitted from AddressBook
    event ReviseRewardAddress(address cnNodeId, address prevRewardAddress, address curRewardAddress);

    enum RequestState {
        Unknown,
        NotConfirmed,
        Executed,
        ExecutionFailed,
        Canceled
    }
    enum Functions {
        Unknown,
        AddAdmin,
        DeleteAdmin,
        UpdateRequirement,
        ClearRequest,
        WithdrawLockupStaking,
        ApproveStakingWithdrawal,
        CancelApprovedStakingWithdrawal,
        UpdateRewardAddress,
        UpdateStakingTracker,
        UpdateVoterAddress
    }
    enum WithdrawalStakingState {
        Unknown,
        Transferred,
        Canceled
    }

    // Constants
    function MAX_ADMIN() external returns (uint256);

    function CONTRACT_TYPE() external returns (string memory);

    function VERSION() external returns (uint256);

    function ADDRESS_BOOK_ADDRESS() external returns (address);

    function STAKE_LOCKUP() external returns (uint256);

    // Initialization
    function setStakingTracker(address _tracker) external;

    function setGCId(uint256 _gcId) external;

    function reviewInitialConditions() external;

    function depositLockupStakingAndInit() external payable;

    // Submit multisig request
    function submitAddAdmin(address _admin) external;

    function submitDeleteAdmin(address _admin) external;

    function submitUpdateRequirement(uint256 _requirement) external;

    function submitClearRequest() external;

    function submitWithdrawLockupStaking(address payable _to, uint256 _value) external;

    function submitApproveStakingWithdrawal(address _to, uint256 _value) external;

    function submitCancelApprovedStakingWithdrawal(uint256 _approvedWithdrawalId) external;

    function submitUpdateRewardAddress(address _rewardAddress) external;

    function submitUpdateStakingTracker(address _tracker) external;

    function submitUpdateVoterAddress(address _voterAddress) external;

    // Specific multisig operations
    function addAdmin(address _admin) external;

    function deleteAdmin(address _admin) external;

    function updateRequirement(uint256 _requirement) external;

    function clearRequest() external;

    function withdrawLockupStaking(address payable _to, uint256 _value) external;

    function approveStakingWithdrawal(address _to, uint256 _value) external;

    function cancelApprovedStakingWithdrawal(uint256 _approvedWithdrawalId) external;

    function updateRewardAddress(address _rewardAddress) external;

    function updateStakingTracker(address _tracker) external;

    function updateVoterAddress(address _voterAddress) external;

    // Confirm multisig request
    function confirmRequest(
        uint256 _id,
        Functions _functionId,
        bytes32 _firstArg,
        bytes32 _secondArg,
        bytes32 _thirdArg
    ) external;

    function revokeConfirmation(
        uint256 _id,
        Functions _functionId,
        bytes32 _firstArg,
        bytes32 _secondArg,
        bytes32 _thirdArg
    ) external;

    // Public functions
    function stakeKlay() external payable;

    receive() external payable;

    function withdrawApprovedStaking(uint256 _approvedWithdrawalId) external;

    function acceptRewardAddress(address _rewardAddress) external;

    // Getters
    function gcId() external view returns (uint256);

    function nodeId() external view returns (address);

    function rewardAddress() external view returns (address);

    function pendingRewardAddress() external view returns (address);

    function stakingTracker() external view returns (address);

    function voterAddress() external view returns (address);

    function getReviewers() external view returns (address[] memory reviewers);

    function getState()
        external
        view
        returns (
            address contractValidator,
            address nodeId,
            address rewardAddress,
            address[] memory adminList,
            uint256 requirement,
            uint256[] memory unlockTime,
            uint256[] memory unlockAmount,
            bool allReviewed,
            bool isInitialized
        );

    function getRequestIds(
        uint256 _from,
        uint256 _to,
        RequestState _state
    ) external view returns (uint256[] memory ids);

    function getRequestInfo(
        uint256 _id
    )
        external
        view
        returns (
            Functions functionId,
            bytes32 firstArg,
            bytes32 secondArg,
            bytes32 thirdArg,
            address proposer,
            address[] memory confirmers,
            RequestState state
        );

    function getLockupStakingInfo()
        external
        view
        returns (
            uint256[] memory unlockTime,
            uint256[] memory unlockAmount,
            uint256 initial,
            uint256 remaining,
            uint256 withdrawable
        );

    function getApprovedStakingWithdrawalIds(
        uint256 _from,
        uint256 _to,
        WithdrawalStakingState _state
    ) external view returns (uint256[] memory ids);

    function getApprovedStakingWithdrawalInfo(
        uint256 _index
    ) external view returns (address to, uint256 value, uint256 withdrawableFrom, WithdrawalStakingState state);
}

// Copyright 2022 The klaytn Authors
// This file is part of the klaytn library.
//
// The klaytn library is free software: you can redistribute it and/or modify
// it under the terms of the GNU Lesser General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// The klaytn library is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
// GNU Lesser General Public License for more details.
//
// You should have received a copy of the GNU Lesser General Public License
// along with the klaytn library. If not, see <http://www.gnu.org/licenses/>.

pragma solidity ^0.8.0;

// Features
// 1. Administration
//   - Manage multisig admins.
//   - Every multisig operations must be approved (either submit or confirm)
//     by exactly `requirement` number of admins.
//   - Additionally a `contractValidator` takes part in contract initialization.
//   - Functions
//     - multisig AddAdmin: add an admin address
//     - multisig DeleteAdmin: delete an admin address
//     - multisig UpdateRequirement: change multisig threshold
//     - multisig ClearRequest: cancel all pending (NotConfirmed) multisig requests
//
// 2. Lockup stakes (Initial lockup)
//   - Initial lockup is a set of long-term fixed lockups.
//   - Every admins and the contractValidator must agree to the conditions
//     for this contract to initialize.
//   - KLAYs must be deposited for this contract to initialize.
//   - Functions
//     - reviewInitialConditions(): Agree to the initlal lockup conditions
//     - depositLockupStakingAndInit(): Deposit requried amount
//     - multisig WithdrawLockupStaking: Withdraw unlocked amount
//
// 3. Non-lockup stakes (Free stake)
//   - Free stakes can be added or removed at any time on admins' discretion.
//   - Free stakes can be added either by calling stakeKlay() or sending
//     a transaction to this contract with nonzero KLAY (via fallback).
//   - It takes STAKE_LOCKUP after withdrawal request to actually take out the KLAY.
//   - Functions
//     - multisig ApproveStakingWithdrawal: Schedule a withdrawal
//     - multisig CancelApprovedStakingWithdrawal: Cancel a withdrawal request
//     - withdrawApprovedStaking(): Take out the KLAY or cancel an expired withdrawal request.
//
// 4. External accounts
//   - Several addresses constitute the identity of this CN.
//   - Among them, RewardAddress can be modified via CnStaking contract.
//   - Functions
//     - multisig UpdateRewardAddress: Setup pendingRewardAddress
//     - acceptRewardAddress(): Request AddressBook to change reward address.
//     - multisig UpdateStakingTracker: Change the StakingTracker contract to report stakes.
//     - multisig UpdateVoterAddress: Change the Voter account and notify to StakingTracker.

// Code organization
// - Constants
// - States
// - Modifiers
// - Mutators
//   - Constructor and initializers
//   - Specific multisig operations
//   - Generic multisig facility
//   - Private helpers
//   - Other public functions
// - Getters

contract CnStakingV2 is ICnStakingV2 {
    // Constants
    // - Constants are defined as virtual functions to allow easier unit tests.
    uint256 public constant ONE_WEEK = 1 weeks;

    function MAX_ADMIN() public view virtual override returns (uint256) {
        return 50;
    }

    function CONTRACT_TYPE() public view virtual override returns (string memory) {
        return "CnStakingContract";
    }

    function VERSION() public view virtual override returns (uint256) {
        return 2;
    }

    function ADDRESS_BOOK_ADDRESS() public view virtual override returns (address) {
        return 0x0000000000000000000000000000000000000400;
    }

    function STAKE_LOCKUP() public view virtual override returns (uint256) {
        return ONE_WEEK;
    }

    // State variables

    // Multisig admin list
    address public contractValidator; // temporary admin only used during initialization
    address[] public adminList; // all persistent admins
    uint256 public requirement; // this number of admins must approve a request
    mapping(address => bool) public isAdmin;

    // Multisig requests
    uint256 public lastClearedId; // For efficient ClearRequest
    uint256 public requestCount;
    mapping(uint256 => Request) private requestMap;
    struct Request {
        Functions functionId;
        bytes32 firstArg;
        bytes32 secondArg;
        bytes32 thirdArg;
        address requestProposer;
        address[] confirmers;
        RequestState state;
    }

    // Initial lockup
    LockupConditions public lockupConditions;
    uint256 public initialLockupStaking;
    uint256 public remainingLockupStaking;
    bool public isInitialized;
    struct LockupConditions {
        uint256[] unlockTime;
        uint256[] unlockAmount;
        bool allReviewed;
        uint256 reviewedCount;
        mapping(address => bool) reviewedAdmin;
    }

    // Free stakes
    uint256 public staking;
    uint256 public unstaking;
    uint256 public withdrawalRequestCount;
    mapping(uint256 => WithdrawalRequest) private withdrawalRequestMap;
    struct WithdrawalRequest {
        address to;
        uint256 value;
        uint256 withdrawableFrom;
        WithdrawalStakingState state;
    }

    // External accounts
    uint256 public override gcId; // used to group staking contracts
    address public override nodeId; // informational
    address public override rewardAddress; // informational
    address public override pendingRewardAddress; // used in updateRewardAddress in progress
    address public override stakingTracker; // used to call refreshStake(), refreshVoter()
    address public override voterAddress; // read by StakingTracker

    modifier onlyMultisigTx() {
        require(msg.sender == address(this), "Not a multisig-transaction.");
        _;
    }

    modifier onlyAdmin(address _admin) {
        require(isAdmin[_admin], "Address is not admin.");
        _;
    }

    modifier adminDoesNotExist(address _admin) {
        require(!isAdmin[_admin], "Admin already exists.");
        _;
    }

    modifier notNull(address _address) {
        require(_address != address(0), "Address is null");
        _;
    }

    modifier notConfirmedRequest(uint256 _id) {
        require(requestMap[_id].state == RequestState.NotConfirmed, "Must be at not-confirmed state.");
        _;
    }

    modifier validRequirement(uint256 _adminCount, uint256 _requirement) {
        require(
            _adminCount <= MAX_ADMIN() && _requirement <= _adminCount && _requirement != 0 && _adminCount != 0,
            "Invalid requirement."
        );
        _;
    }

    modifier beforeInit() {
        require(isInitialized == false, "Contract has been initialized.");
        _;
    }

    modifier afterInit() {
        require(isInitialized == true, "Contract is not initialized.");
        _;
    }

    // Initialization functions

    /// @dev Fill in initial values for the contract
    /// Emits a DeployContract event.
    /// @param _contractValidator  A temporary admin to perform initial condition checks
    /// @param _nodeId             The NodeID of this CN
    /// @param _rewardAddress      The RewardBase of this CN
    /// @param _cnAdminlist        Initial list of admins
    /// @param _requirement        Number of required multisig confirmations
    /// @param _unlockTime         List of initial lockup deadlines in block timestamp
    /// @param _unlockAmount       List of initial lockup amounts in peb
    constructor(
        address _contractValidator,
        address _nodeId,
        address _rewardAddress,
        address[] memory _cnAdminlist,
        uint256 _requirement,
        uint256[] memory _unlockTime,
        uint256[] memory _unlockAmount
    )
        notNull(_contractValidator)
        notNull(_nodeId)
        notNull(_rewardAddress)
        validRequirement(_cnAdminlist.length, _requirement)
    {
        // Sanitize _cnAdminlist
        isAdmin[_contractValidator] = true;
        for (uint256 i = 0; i < _cnAdminlist.length; i++) {
            require(!isAdmin[_cnAdminlist[i]] && _cnAdminlist[i] != address(0), "Address is null or not unique.");
            isAdmin[_cnAdminlist[i]] = true;
        }

        // Sanitize _unlockTime and _unlockAmount
        require(
            _unlockTime.length != 0 && _unlockAmount.length != 0 && _unlockTime.length == _unlockAmount.length,
            "Invalid unlock time and amount."
        );
        uint256 unlockTime = block.timestamp;

        for (uint256 i = 0; i < _unlockAmount.length; i++) {
            require(unlockTime < _unlockTime[i], "Unlock time is not in ascending order.");
            require(_unlockAmount[i] > 0, "Amount is not positive number.");
            unlockTime = _unlockTime[i];
        }

        contractValidator = _contractValidator;
        nodeId = _nodeId;
        rewardAddress = _rewardAddress;

        adminList = _cnAdminlist;
        requirement = _requirement;

        lockupConditions.unlockTime = _unlockTime;
        lockupConditions.unlockAmount = _unlockAmount;
        isInitialized = false;

        emit DeployContract(
            CONTRACT_TYPE(),
            _contractValidator,
            _nodeId,
            _rewardAddress,
            _cnAdminlist,
            _requirement,
            _unlockTime,
            _unlockAmount
        );
    }

    /// @dev Set the initial stakingTracker address
    /// Emits a UpdateStakingTracker event.
    /// This step can be skipped if automatic StakingTracker refresh is not needed.
    function setStakingTracker(address _tracker) external override beforeInit onlyAdmin(msg.sender) notNull(_tracker) {
        require(validStakingTracker(_tracker), "Invalid contract");

        stakingTracker = _tracker;
        emit UpdateStakingTracker(_tracker);
    }

    /// @dev Set the gcId
    /// The gcId never changes once initialized.
    /// Emits a UpdateCouncilId event.
    function setGCId(uint256 _gcId) external override beforeInit onlyAdmin(msg.sender) {
        require(_gcId != 0, "GC ID cannot be zero");
        gcId = _gcId;
        emit UpdateGCId(_gcId);
    }

    /// @dev Agree on the initial lockup conditions
    /// The contractValidator and every initial admins (cnAdminList) must agree
    /// for this contract to initialize.
    /// Emits a ReviewInitialConditions event.
    /// Emits a CompleteReviewInitialConditions if everyone has reviewed.
    function reviewInitialConditions() external override beforeInit onlyAdmin(msg.sender) {
        require(lockupConditions.reviewedAdmin[msg.sender] == false, "Msg.sender already reviewed.");
        lockupConditions.reviewedAdmin[msg.sender] = true;
        lockupConditions.reviewedCount++;
        emit ReviewInitialConditions(msg.sender);

        if (lockupConditions.reviewedCount == adminList.length + 1) {
            lockupConditions.allReviewed = true;
            emit CompleteReviewInitialConditions();
        }
    }

    /// @dev Completes the contract initialization by depositing initial lockup amounts.
    /// Everyone must have agreed on initial lockup conditions,
    /// The transaction must send exactly the initial lockup amount of KLAY.
    /// Emits a DepositLockupStakingAndInit event.
    function depositLockupStakingAndInit() external payable override beforeInit {
        require(gcId != 0, "GC ID cannot be zero");
        require(lockupConditions.allReviewed == true, "Reviewing is not finished.");

        uint256 requiredStakingAmount;
        for (uint256 i = 0; i < lockupConditions.unlockAmount.length; i++) {
            requiredStakingAmount += lockupConditions.unlockAmount[i];
        }
        require(msg.value == requiredStakingAmount, "Value does not match.");
        initialLockupStaking = requiredStakingAmount;
        remainingLockupStaking = requiredStakingAmount;

        // Remove the temporary admin (i.e. contractValidator)
        isAdmin[contractValidator] = false;
        delete contractValidator;

        isInitialized = true;
        emit DepositLockupStakingAndInit(msg.sender, msg.value);
    }

    // Multisig operations

    /// @dev Submit a request to add an admin to adminList
    /// @param _admin  new admin address
    function submitAddAdmin(
        address _admin
    )
        external
        override
        afterInit
        onlyAdmin(msg.sender)
        notNull(_admin)
        adminDoesNotExist(_admin)
        validRequirement(adminList.length + 1, requirement)
    {
        uint256 id = submitRequest(Functions.AddAdmin, toBytes32(_admin), 0, 0);
        confirmRequest(id);
    }

    /// @dev Add an admin to adminList
    /// @param _admin  new admin address
    /// Emits an AddAdmin event.
    /// All outstanding requests (i.e. NotConfirmed) are canceled.
    function addAdmin(
        address _admin
    )
        external
        override
        onlyMultisigTx
        notNull(_admin)
        adminDoesNotExist(_admin)
        validRequirement(adminList.length + 1, requirement)
    {
        isAdmin[_admin] = true;
        adminList.push(_admin);
        clearRequest();
        emit AddAdmin(_admin);
    }

    /// @dev Submit a request to delete an admin from adminList
    /// @param _admin  the admin address
    function submitDeleteAdmin(
        address _admin
    )
        external
        override
        afterInit
        onlyAdmin(msg.sender)
        notNull(_admin)
        onlyAdmin(_admin)
        validRequirement(adminList.length - 1, requirement)
    {
        uint256 id = submitRequest(Functions.DeleteAdmin, toBytes32(_admin), 0, 0);
        confirmRequest(id);
    }

    /// @dev Delete an admin from adminList
    /// @param _admin  the admin address
    /// Emits a DeleteAdmin event.
    /// All outstanding requests (i.e. NotConfirmed) are canceled.
    function deleteAdmin(
        address _admin
    )
        external
        override
        onlyMultisigTx
        notNull(_admin)
        onlyAdmin(_admin)
        validRequirement(adminList.length - 1, requirement)
    {
        deleteArrayElement(adminList, _admin);
        isAdmin[_admin] = false;
        clearRequest();
        emit DeleteAdmin(_admin);
    }

    /// @dev submit a request to update the confirmation threshold
    /// @param _requirement  new confirmation threshold
    function submitUpdateRequirement(
        uint256 _requirement
    ) external override afterInit onlyAdmin(msg.sender) validRequirement(adminList.length, _requirement) {
        require(_requirement != requirement, "Invalid value");
        uint256 id = submitRequest(Functions.UpdateRequirement, bytes32(_requirement), 0, 0);
        confirmRequest(id);
    }

    /// @dev update the confirmation threshold
    /// @param _requirement  new confirmation threshold
    /// Emits an UpdateRequirement event.
    /// All outstanding requests (i.e. NotConfirmed) are canceled.
    function updateRequirement(
        uint256 _requirement
    ) external override onlyMultisigTx validRequirement(adminList.length, _requirement) {
        requirement = _requirement;
        clearRequest();
        emit UpdateRequirement(_requirement);
    }

    /// @dev submit a request to cancel all outstanding (i.e. NotConfirmed) requests
    function submitClearRequest() external override afterInit onlyAdmin(msg.sender) {
        uint256 id = submitRequest(Functions.ClearRequest, 0, 0, 0);
        confirmRequest(id);
    }

    /// @dev cancel all outstanding (i.e. NotConfirmed) requests
    /// Emits a ClearRequest event.
    function clearRequest() public override onlyMultisigTx {
        for (uint256 i = lastClearedId; i < requestCount; i++) {
            if (requestMap[i].state == RequestState.NotConfirmed) {
                requestMap[i].state = RequestState.Canceled;
            }
        }
        lastClearedId = requestCount;
        emit ClearRequest();
    }

    /// @dev Submit a request to withdraw a part of initial lockup stakes
    ///
    /// Max withdrawable amount is (unlocked - withdrawn),
    /// where unlocked = amounts that lockup period has passed,
    /// and withdrawn = (initial - remaining).
    ///
    /// @param _to     The recipient address
    /// @param _value  The amount
    function submitWithdrawLockupStaking(
        address payable _to,
        uint256 _value
    ) external override afterInit onlyAdmin(msg.sender) notNull(_to) {
        (, , , , uint256 withdrawableAmount) = getLockupStakingInfo();
        require(_value > 0 && _value <= withdrawableAmount, "Invalid value.");

        uint256 id = submitRequest(Functions.WithdrawLockupStaking, toBytes32(_to), bytes32(_value), 0);
        confirmRequest(id);
    }

    /// @dev Withdraw a part of initial lockup stakes
    /// Emits a WithdrawLockupStaking event.
    function withdrawLockupStaking(address payable _to, uint256 _value) external override onlyMultisigTx notNull(_to) {
        (, , , , uint256 withdrawableAmount) = getLockupStakingInfo();
        require(_value > 0 && _value <= withdrawableAmount, "Value is not withdrawable.");

        remainingLockupStaking -= _value;

        (bool success, ) = _to.call{value: _value}("");
        require(success, "Transfer failed.");

        safeRefreshStake();
        emit WithdrawLockupStaking(_to, _value);
    }

    /// @dev submit a request to withdraw a part of free stakes.
    ///
    /// Creates a new WithdrawalRequest
    /// The WithdrawalRequest is withdrawable from request creation + STAKE_LOCKUP.
    /// The WithdrawalRequest expires from request creation + 2 * STAKE_LOCKUP.
    ///
    /// Max withdrawable amount is (staked - unstaking).
    /// Once the WithdrawalRequest is created, unstaking amount increases.
    ///
    /// @param _to     The recipient address
    /// @param _value  The amount
    function submitApproveStakingWithdrawal(
        address _to,
        uint256 _value
    ) external override afterInit onlyAdmin(msg.sender) notNull(_to) {
        require(_value > 0 && _value <= staking, "Invalid value.");
        require(unstaking + _value <= staking, "Too much outstanding withdrawal");
        uint256 id = submitRequest(Functions.ApproveStakingWithdrawal, toBytes32(_to), bytes32(_value), 0);
        confirmRequest(id);
    }

    /// @dev Withdraw a part of free stakes.
    /// Emits a ApproveStakingWithdrawal event.
    function approveStakingWithdrawal(address _to, uint256 _value) external override onlyMultisigTx notNull(_to) {
        require(_value > 0 && _value <= staking, "Invalid value.");
        require(unstaking + _value <= staking, "Too much outstanding withdrawal");
        uint256 id = withdrawalRequestCount;
        withdrawalRequestCount++;

        uint256 time = block.timestamp + STAKE_LOCKUP();
        withdrawalRequestMap[id] = WithdrawalRequest({
            to: _to,
            value: _value,
            withdrawableFrom: time,
            state: WithdrawalStakingState.Unknown
        });
        unstaking += _value;
        safeRefreshStake();
        emit ApproveStakingWithdrawal(id, _to, _value, time);
    }

    /// @dev submit a request to cancel a withdrawal request
    /// The withdrawal request ID can be obtained from ApproveStakingWithdrawal event
    /// or getApprovedStakingWithdrawalIds().
    /// Unstaking amount decreases.
    function submitCancelApprovedStakingWithdrawal(uint256 _id) external override afterInit onlyAdmin(msg.sender) {
        WithdrawalRequest storage request = withdrawalRequestMap[_id];
        require(request.to != address(0), "Withdrawal request does not exist.");
        require(request.state == WithdrawalStakingState.Unknown, "Invalid state.");

        uint256 id = submitRequest(Functions.CancelApprovedStakingWithdrawal, bytes32(_id), 0, 0);
        confirmRequest(id);
    }

    /// @dev cancel a withdrawal request
    /// Emits a CancelApprovedStakingWithdrawal event.
    function cancelApprovedStakingWithdrawal(uint256 _id) external override onlyMultisigTx {
        WithdrawalRequest storage request = withdrawalRequestMap[_id];
        require(request.to != address(0), "Withdrawal request does not exist.");
        require(request.state == WithdrawalStakingState.Unknown, "Invalid state.");

        request.state = WithdrawalStakingState.Canceled;
        unstaking -= request.value;
        safeRefreshStake();
        emit CancelApprovedStakingWithdrawal(_id, request.to, request.value);
    }

    /// @dev submit a request to update the reward address of this CN
    function submitUpdateRewardAddress(address _addr) external override afterInit onlyAdmin(msg.sender) {
        uint256 id = submitRequest(Functions.UpdateRewardAddress, toBytes32(_addr), 0, 0);
        confirmRequest(id);
    }

    /// @dev Update the reward address in the AddressBook
    /// Emits an UpdateRewardAddress event.
    /// Need to call acceptRewardAddress() to reflect the change to AddressBook.
    /// The address can be null, which cancels the reward address update attempt.
    function updateRewardAddress(address _addr) external override onlyMultisigTx {
        pendingRewardAddress = _addr;
        emit UpdateRewardAddress(_addr);
    }

    /// @dev submit a request to update the staking tracker this CN reports to
    /// Should not be called if there is an active proposal
    function submitUpdateStakingTracker(
        address _tracker
    ) external override afterInit onlyAdmin(msg.sender) notNull(_tracker) {
        require(validStakingTracker(_tracker), "Invalid contract");
        if (stakingTracker != address(0)) {
            IStakingTracker(stakingTracker).refreshStake(address(this));
            require(
                IStakingTracker(stakingTracker).getLiveTrackerIds().length == 0,
                "Cannot update tracker when there is an active tracker"
            );
        }

        uint256 id = submitRequest(Functions.UpdateStakingTracker, toBytes32(_tracker), 0, 0);
        confirmRequest(id);
    }

    /// @dev Update the staking tracker
    /// Emits an UpdateStakingTracker event.
    /// Should not be called if there is an active proposal
    function updateStakingTracker(address _tracker) external override onlyMultisigTx notNull(_tracker) {
        require(validStakingTracker(_tracker), "Invalid contract");
        if (stakingTracker != address(0)) {
            IStakingTracker(stakingTracker).refreshStake(address(this));
            require(
                IStakingTracker(stakingTracker).getLiveTrackerIds().length == 0,
                "Cannot update tracker when there is an active tracker"
            );
        }

        stakingTracker = _tracker;
        emit UpdateStakingTracker(_tracker);
    }

    /// @dev submit a request to update the voter address of this CN
    function submitUpdateVoterAddress(address _addr) external override afterInit onlyAdmin(msg.sender) {
        if (stakingTracker != address(0) && _addr != address(0)) {
            address oldGCId = IStakingTracker(stakingTracker).voterToGCId(_addr);
            require(oldGCId == address(0), "Voter address already taken");
        }
        uint256 id = submitRequest(Functions.UpdateVoterAddress, toBytes32(_addr), 0, 0);
        confirmRequest(id);
    }

    /// @dev Update the voter address of this CN
    /// Emits an UpdateVoterAddress event.
    function updateVoterAddress(address _addr) external override onlyMultisigTx {
        voterAddress = _addr;

        if (stakingTracker != address(0)) {
            IStakingTracker(stakingTracker).refreshVoter(address(this));
        }
        emit UpdateVoterAddress(_addr);
    }

    // Generic multisig facility

    /// @dev Submits a request
    /// Emits a SubmitRequest event.
    /// @return  the request ID
    function submitRequest(
        Functions _functionId,
        bytes32 _firstArg,
        bytes32 _secondArg,
        bytes32 _thirdArg
    ) private returns (uint256) {
        uint256 id = requestCount;
        requestCount++;

        requestMap[id] = Request({
            functionId: _functionId,
            firstArg: _firstArg,
            secondArg: _secondArg,
            thirdArg: _thirdArg,
            requestProposer: msg.sender,
            confirmers: new address[](0),
            state: RequestState.NotConfirmed
        });
        emit SubmitRequest(id, msg.sender, _functionId, _firstArg, _secondArg, _thirdArg);
        return id;
    }

    /// @dev Confirm a submitted request by another admin
    /// Note that a submitXYZ() automatically calls confirmRequest().
    /// Therefore an explicit confirmRequest() is only relevant when requirement >= 2.
    ///
    /// Emits a ConfirmRequest event.
    /// The necessary data can be obtained from SubmitRequest event or getRequestInfo().
    ///
    /// @param _id          The request ID
    /// @param _functionId  The function ID in enum Functions
    /// @param _firstArg    The first argument
    /// @param _secondArg   The second argument
    /// @param _thirdArg    The third argument
    function confirmRequest(
        uint256 _id,
        Functions _functionId,
        bytes32 _firstArg,
        bytes32 _secondArg,
        bytes32 _thirdArg
    ) public override notConfirmedRequest(_id) onlyAdmin(msg.sender) {
        require(!hasConfirmed(_id, msg.sender), "Msg.sender already confirmed.");
        require(
            requestMap[_id].functionId == _functionId &&
                requestMap[_id].firstArg == _firstArg &&
                requestMap[_id].secondArg == _secondArg &&
                requestMap[_id].thirdArg == _thirdArg,
            "Function id and arguments do not match."
        );

        requestMap[_id].confirmers.push(msg.sender);
        emit ConfirmRequest(_id, msg.sender, _functionId, _firstArg, _secondArg, _thirdArg, requestMap[_id].confirmers);

        if (requestMap[_id].confirmers.length >= requirement) {
            executeRequest(_id);
        }
    }

    /// @dev Shortcut of confirmRequest(...)
    /// Used by submitXYZ() functions.
    function confirmRequest(uint256 id) private {
        confirmRequest(
            id,
            requestMap[id].functionId,
            requestMap[id].firstArg,
            requestMap[id].secondArg,
            requestMap[id].thirdArg
        );
    }

    /// @dev Revoke a confirmation to a request
    /// If the sender is the proposer of the request, the request is canceled.
    /// Otherwise, the sender is simply deleted from the confirmers list.
    ///
    /// Emits a CancelRequest or RevokeConfirmation event.
    /// The necessary data can be obtained from SubmitRequest event or getRequestInfo().
    ///
    /// @param _id          The request ID
    /// @param _functionId  The function ID in enum Functions
    /// @param _firstArg    The first argument
    /// @param _secondArg   The second argument
    /// @param _thirdArg    The third argument
    function revokeConfirmation(
        uint256 _id,
        Functions _functionId,
        bytes32 _firstArg,
        bytes32 _secondArg,
        bytes32 _thirdArg
    ) external override notConfirmedRequest(_id) onlyAdmin(msg.sender) {
        require(hasConfirmed(_id, msg.sender), "Msg.sender has not confirmed.");
        require(
            requestMap[_id].functionId == _functionId &&
                requestMap[_id].firstArg == _firstArg &&
                requestMap[_id].secondArg == _secondArg &&
                requestMap[_id].thirdArg == _thirdArg,
            "Function id and arguments do not match."
        );

        if (requestMap[_id].requestProposer == msg.sender) {
            requestMap[_id].state = RequestState.Canceled;
            emit CancelRequest(
                _id,
                msg.sender,
                requestMap[_id].functionId,
                requestMap[_id].firstArg,
                requestMap[_id].secondArg,
                requestMap[_id].thirdArg
            );
        } else {
            deleteArrayElement(requestMap[_id].confirmers, msg.sender);
            emit RevokeConfirmation(
                _id,
                msg.sender,
                requestMap[_id].functionId,
                requestMap[_id].firstArg,
                requestMap[_id].secondArg,
                requestMap[_id].thirdArg,
                requestMap[_id].confirmers
            );
        }
    }

    /// @dev execute a requested function
    /// Used by confirmRequest when enough confirmations are made.
    /// Emits a ExecuteRequestSuccess or ExecuteRequestFailure event.
    function executeRequest(uint256 _id) private {
        bool ok = false;
        bytes memory out;
        Functions funcId = requestMap[_id].functionId;
        bytes32 a1 = requestMap[_id].firstArg;
        bytes32 a2 = requestMap[_id].secondArg;
        bytes32 a3 = requestMap[_id].thirdArg;

        if (funcId == Functions.AddAdmin) {
            (ok, out) = address(this).call(abi.encodeWithSignature("addAdmin(address)", a1));
        } else if (funcId == Functions.DeleteAdmin) {
            (ok, out) = address(this).call(abi.encodeWithSignature("deleteAdmin(address)", a1));
        } else if (funcId == Functions.UpdateRequirement) {
            (ok, out) = address(this).call(abi.encodeWithSignature("updateRequirement(uint256)", a1));
        } else if (funcId == Functions.ClearRequest) {
            (ok, out) = address(this).call(abi.encodeWithSignature("clearRequest()"));
        } else if (funcId == Functions.WithdrawLockupStaking) {
            (ok, out) = address(this).call(abi.encodeWithSignature("withdrawLockupStaking(address,uint256)", a1, a2));
        } else if (funcId == Functions.ApproveStakingWithdrawal) {
            (ok, out) = address(this).call(
                abi.encodeWithSignature("approveStakingWithdrawal(address,uint256)", a1, a2)
            );
        } else if (funcId == Functions.CancelApprovedStakingWithdrawal) {
            (ok, out) = address(this).call(abi.encodeWithSignature("cancelApprovedStakingWithdrawal(uint256)", a1));
        } else if (funcId == Functions.UpdateRewardAddress) {
            (ok, out) = address(this).call(abi.encodeWithSignature("updateRewardAddress(address)", a1));
        } else if (funcId == Functions.UpdateStakingTracker) {
            (ok, out) = address(this).call(abi.encodeWithSignature("updateStakingTracker(address)", a1));
        } else if (funcId == Functions.UpdateVoterAddress) {
            (ok, out) = address(this).call(abi.encodeWithSignature("updateVoterAddress(address)", a1));
        } else {
            revert("Unsupported function");
        }

        if (ok) {
            requestMap[_id].state = RequestState.Executed;
            emit ExecuteRequestSuccess(_id, msg.sender, funcId, a1, a2, a3);
        } else {
            requestMap[_id].state = RequestState.ExecutionFailed;
            emit ExecuteRequestFailure(_id, msg.sender, funcId, a1, a2, a3);
        }
    }

    // Helper functions

    function toBytes32(address _x) private pure returns (bytes32) {
        return bytes32(uint256(uint160(_x)));
    }

    function hasConfirmed(uint256 _id, address addr) private view returns (bool) {
        for (uint i = 0; i < requestMap[_id].confirmers.length; i++) {
            if (requestMap[_id].confirmers[i] == addr) {
                return true;
            }
        }
        return false;
    }

    function deleteArrayElement(address[] storage array, address target) private {
        for (uint i = 0; i < array.length; i++) {
            if (array[i] == target) {
                if (i != array.length - 1) {
                    array[i] = array[array.length - 1];
                }
                array.pop();
                return;
            }
        }
    }

    /// @dev Checks if a given address is valid StakingTracker contract
    function validStakingTracker(address _tracker) private view returns (bool) {
        string memory _type = IStakingTracker(_tracker).CONTRACT_TYPE();
        uint256 _version = IStakingTracker(_tracker).VERSION();
        return (keccak256(bytes(_type)) == keccak256(bytes("StakingTracker")) && _version == 1);
    }

    // Public functions

    /// @dev Add more free stakes
    /// Emits a StakeKlay event.
    function stakeKlay() public payable override afterInit {
        require(msg.value > 0, "Invalid amount.");
        staking += msg.value;
        safeRefreshStake();
        emit StakeKlay(msg.sender, msg.value);
    }

    /// @dev The fallback which add more free stakes
    ///
    /// Note that This fallback only accept transactions with empty calldata.
    /// contract calls with wrong function signature is reverted despite this fallback.
    ///
    /// @dev SWAPSCANNER NOTE: This function is NOT `virtual` on the actual contract.
    receive() external payable virtual override afterInit {
        stakeKlay();
    }

    /// @dev Refresh the balance of this contract recorded in StakingTracker
    /// This function should never revert to allow financial features to work
    /// even if stakingTracker is accidentally malfunctioning.
    function safeRefreshStake() private {
        stakingTracker.call(abi.encodeWithSignature("refreshStake(address)", address(this)));
    }

    /// @dev Take out an approved withdrawal amounts.
    ///
    /// If STAKE_LOCKUP has passed since WithdrawalRequest was created,
    /// an admin can call this function to execute the withdrawal.
    ///
    /// If 2*STAKE_LOCKUP has passed since WithdrawalRequest was created,
    /// the withdrawal is canceled by calling this function.
    ///
    /// Either way, unstaking amount decreases.
    ///
    /// The withdrawal request ID can be obtained from ApproveStakingWithdrawal event
    /// or getApprovedStakingWithdrawalIds().
    function withdrawApprovedStaking(uint256 _id) external override onlyAdmin(msg.sender) {
        WithdrawalRequest storage request = withdrawalRequestMap[_id];
        require(request.to != address(0), "Withdrawal request does not exist.");
        require(request.state == WithdrawalStakingState.Unknown, "Invalid state.");
        require(request.value <= staking, "Value is not withdrawable.");
        require(request.withdrawableFrom <= block.timestamp, "Not withdrawable yet.");

        uint256 withdrawableUntil = request.withdrawableFrom + STAKE_LOCKUP();
        if (withdrawableUntil <= block.timestamp) {
            request.state = WithdrawalStakingState.Canceled;
            unstaking -= request.value;

            safeRefreshStake();
            emit CancelApprovedStakingWithdrawal(_id, request.to, request.value);
        } else {
            request.state = WithdrawalStakingState.Transferred;
            staking -= request.value;
            unstaking -= request.value;

            (bool success, ) = request.to.call{value: request.value}("");
            require(success, "Transfer failed.");

            safeRefreshStake();
            emit WithdrawApprovedStaking(_id, request.to, request.value);
        }
    }

    /// @dev Finish updating the reward address
    /// Must be called from either the pendingRewardAddress, or one of the AddressBook admins.
    /// This step guarantees that the rewardAddress is owned by the current CN.
    ///
    /// Emits an AcceptRewardAddress event.
    /// Also emits a ReviseRewardAddress event from the AddressBook.
    function acceptRewardAddress(address _addr) external override {
        require(canAcceptRewardAddress(), "Unauthorized to accept reward address");
        require(_addr == pendingRewardAddress, "Given address does not match the pending");

        IAddressBook(ADDRESS_BOOK_ADDRESS()).reviseRewardAddress(pendingRewardAddress);
        rewardAddress = pendingRewardAddress;
        pendingRewardAddress = address(0);

        emit UpdateRewardAddress(rewardAddress);
    }

    function canAcceptRewardAddress() private returns (bool) {
        if (msg.sender == pendingRewardAddress) {
            return true;
        }
        (address[] memory abookAdminList, ) = IAddressBook(ADDRESS_BOOK_ADDRESS()).getState();
        for (uint256 i = 0; i < abookAdminList.length; i++) {
            if (msg.sender == abookAdminList[i]) {
                return true;
            }
        }
        return false;
    }

    // Public getters

    /// @dev Return the reviewers of the initial lockup conditions
    /// @return  reviewers addresses
    function getReviewers() external view override beforeInit returns (address[] memory) {
        address[] memory reviewers = new address[](lockupConditions.reviewedCount);
        uint256 id = 0;
        if (lockupConditions.reviewedAdmin[contractValidator] == true) {
            reviewers[id] = contractValidator;
            id++;
        }
        for (uint256 i = 0; i < adminList.length; i++) {
            if (lockupConditions.reviewedAdmin[adminList[i]] == true) {
                reviewers[id] = adminList[i];
                id++;
            }
        }
        return reviewers;
    }

    /// @dev Return the overall adminstrative states
    function getState()
        external
        view
        override
        returns (
            address _contractValidator,
            address _nodeId,
            address _rewardAddress,
            address[] memory _adminList,
            uint256 _requirement,
            uint256[] memory _unlockTime,
            uint256[] memory _unlockAmount,
            bool _allReviewed,
            bool _isInitialized
        )
    {
        return (
            contractValidator,
            nodeId,
            rewardAddress,
            adminList,
            requirement,
            lockupConditions.unlockTime,
            lockupConditions.unlockAmount,
            lockupConditions.allReviewed,
            isInitialized
        );
    }

    /// @dev Query request IDs that matches given state.
    ///
    /// For efficiency, only IDs in range (_from <= id < _to) are searched.
    /// If _to == 0 or _to >= requestCount, then the search range is (_from <= id < requestCount).
    ///
    /// @param _from   search begin index
    /// @param _to     search end index; but search till the end if _to == 0 or _to >= requestCount.
    /// @param _state  request state
    /// @return ids    request IDs satisfying the conditions
    function getRequestIds(
        uint256 _from,
        uint256 _to,
        RequestState _state
    ) external view override returns (uint256[] memory ids) {
        uint256 begin = _from;
        uint256 end = _to;
        if (_to == 0 || _to >= requestCount) {
            end = requestCount;
        }

        // Because memory array cannot grow, we must calculate size first.
        uint cnt = 0;
        for (uint i = begin; i < end; i++) {
            if (requestMap[i].state == _state) {
                cnt++;
            }
        }
        ids = new uint256[](cnt);
        cnt = 0;
        for (uint i = begin; i < end; i++) {
            if (requestMap[i].state == _state) {
                ids[cnt] = i;
                cnt++;
            }
        }
        return ids;
    }

    /// @dev Query a request details
    /// @param _id  requestID
    function getRequestInfo(
        uint256 _id
    )
        external
        view
        override
        returns (
            Functions functionId,
            bytes32 firstArg,
            bytes32 secondArg,
            bytes32 thirdArg,
            address proposer,
            address[] memory confirmers,
            RequestState state
        )
    {
        Request storage r = requestMap[_id];
        return (r.functionId, r.firstArg, r.secondArg, r.thirdArg, r.requestProposer, r.confirmers, r.state);
    }

    /// @dev Query initial lockup status
    /// @return unlockTime    List of unlocking times in timestamp
    /// @return unlockAmount  List of unlocking amounts
    /// @return initial       Initial lockup amount
    /// @return remaining     Remaining lockup amount = (initial - withdrawn)
    /// @return withdrawable  Max withdrawable amount = (unlocked - withdrawn)
    function getLockupStakingInfo()
        public
        view
        override
        afterInit
        returns (
            uint256[] memory unlockTime,
            uint256[] memory unlockAmount,
            uint256 initial,
            uint256 remaining,
            uint256 withdrawable
        )
    {
        uint256 unlockedAmount = 0;
        for (uint256 i = 0; i < lockupConditions.unlockTime.length; i++) {
            if (block.timestamp > lockupConditions.unlockTime[i]) {
                unlockedAmount += lockupConditions.unlockAmount[i];
            }
        }

        uint256 withdrawnAmount = initialLockupStaking - remainingLockupStaking;
        uint256 withdrawableAmount = unlockedAmount - withdrawnAmount;

        return (
            lockupConditions.unlockTime,
            lockupConditions.unlockAmount,
            initialLockupStaking,
            remainingLockupStaking,
            withdrawableAmount
        );
    }

    /// @dev Query withdrawal IDs that matches given state.
    ///
    /// For efficiency, only IDs in range (_from <= id < _to) are searched.
    /// If _to == 0 or _to >= requestCount, then the search range is (_from <= id < requestCount).
    ///
    /// @param _from   search begin index
    /// @param _to     search end index; but search till the end if _to == 0 or _to >= requestCount.
    /// @param _state  withdrawal state
    /// @return ids    withdrawal IDs satisfying the conditions
    function getApprovedStakingWithdrawalIds(
        uint256 _from,
        uint256 _to,
        WithdrawalStakingState _state
    ) external view override returns (uint256[] memory ids) {
        uint256 begin = _from;
        uint256 end = _to;
        if (_to == 0 || _to >= withdrawalRequestCount) {
            end = withdrawalRequestCount;
        }

        // Because memory array cannot grow, we must calculate size first.
        uint cnt = 0;
        for (uint i = begin; i < end; i++) {
            if (withdrawalRequestMap[i].state == _state) {
                cnt += 1;
            }
        }
        ids = new uint256[](cnt);
        cnt = 0;
        for (uint i = begin; i < end; i++) {
            if (withdrawalRequestMap[i].state == _state) {
                ids[cnt] = i;
                cnt++;
            }
        }
        return ids;
    }

    /// @dev Query a withdrawal request details
    /// @param _index  withdrawal request ID
    /// @return to                recipient
    /// @return value             withdrawing amount
    /// @return withdrawableFrom  withdrawable timestamp
    /// @return state             the request state
    function getApprovedStakingWithdrawalInfo(
        uint256 _index
    )
        external
        view
        override
        returns (address to, uint256 value, uint256 withdrawableFrom, WithdrawalStakingState state)
    {
        return (
            withdrawalRequestMap[_index].to,
            withdrawalRequestMap[_index].value,
            withdrawalRequestMap[_index].withdrawableFrom,
            withdrawalRequestMap[_index].state
        );
    }
}

interface IAddressBook {
    function getState() external view returns (address[] memory, uint256);

    function reviseRewardAddress(address) external;
}

interface IStakingTracker {
    function refreshStake(address staking) external;

    function refreshVoter(address voter) external;

    function CONTRACT_TYPE() external view returns (string memory);

    function VERSION() external view returns (uint256);

    function voterToGCId(address voter) external view returns (address nodeId);

    function getLiveTrackerIds() external view returns (uint256[] memory);
}

// Copyright 2019 The klaytn Authors
// This file is part of the klaytn library.
//
// The klaytn library is free software: you can redistribute it and/or modify
// it under the terms of the GNU Lesser General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// The klaytn library is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
// GNU Lesser General Public License for more details.
//
// You should have received a copy of the GNU Lesser General Public License
// along with the klaytn library. If not, see <http://www.gnu.org/licenses/>.
//
// Changes by Swapscanner:
// - Modified to support higher solidity version.

pragma solidity >=0.8.0 <0.9.0;

/**
 * @title SafeMath
 * @dev Unsigned math operations with safety checks that revert on error
 */
library SafeMath {
    /**
     * @dev Multiplies two unsigned integers, reverts on overflow.
     */
    function mul(uint256 a, uint256 b) internal pure returns (uint256) {
        // Gas optimization: this is cheaper than requiring 'a' not being zero, but the
        // benefit is lost if 'b' is also tested.
        // See: https://github.com/OpenZeppelin/openzeppelin-solidity/pull/522
        if (a == 0) {
            return 0;
        }

        uint256 c = a * b;
        require(c / a == b);

        return c;
    }

    /**
     * @dev Integer division of two unsigned integers truncating the quotient, reverts on division by zero.
     */
    function div(uint256 a, uint256 b) internal pure returns (uint256) {
        // Solidity only automatically asserts when dividing by 0
        require(b > 0);
        uint256 c = a / b;
        // assert(a == b * c + a % b); // There is no case in which this doesn't hold

        return c;
    }

    /**
     * @dev Subtracts two unsigned integers, reverts on overflow (i.e. if subtrahend is greater than minuend).
     */
    function sub(uint256 a, uint256 b) internal pure returns (uint256) {
        require(b <= a);
        uint256 c = a - b;

        return c;
    }

    /**
     * @dev Adds two unsigned integers, reverts on overflow.
     */
    function add(uint256 a, uint256 b) internal pure returns (uint256) {
        uint256 c = a + b;
        require(c >= a);

        return c;
    }

    /**
     * @dev Divides two unsigned integers and returns the remainder (unsigned integer modulo),
     * reverts when dividing by zero.
     */
    function mod(uint256 a, uint256 b) internal pure returns (uint256) {
        require(b != 0);
        return a % b;
    }
}

// Copyright 2019 The klaytn Authors
// This file is part of the klaytn library.
//
// The klaytn library is free software: you can redistribute it and/or modify
// it under the terms of the GNU Lesser General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// The klaytn library is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
// GNU Lesser General Public License for more details.
//
// You should have received a copy of the GNU Lesser General Public License
// along with the klaytn library. If not, see <http://www.gnu.org/licenses/>.
//
// Changes by Swapscanner:
// - Modified to support higher solidity version.

pragma solidity >=0.8.0 <0.9.0;

contract CnStakingContract {
    using SafeMath for uint256;
    /*
     *  Events
     */
    event DeployContract(
        string contractType,
        address contractValidator,
        address nodeId,
        address rewardAddress,
        address[] cnAdminList,
        uint256 requirement,
        uint256[] unlockTime,
        uint256[] unlockAmount
    );
    event ReviewInitialConditions(address indexed from);
    event CompleteReviewInitialConditions();
    event DepositLockupStakingAndInit(address from, uint256 value);

    event SubmitRequest(
        uint256 indexed id,
        address indexed from,
        Functions functionId,
        bytes32 firstArg,
        bytes32 secondArg,
        bytes32 thirdArg
    );
    event ConfirmRequest(
        uint256 indexed id,
        address indexed from,
        Functions functionId,
        bytes32 firstArg,
        bytes32 secondArg,
        bytes32 thirdArg,
        address[] confirmers
    );
    event RevokeConfirmation(
        uint256 indexed id,
        address indexed from,
        Functions functionId,
        bytes32 firstArg,
        bytes32 secondArg,
        bytes32 thirdArg,
        address[] confirmers
    );
    event CancelRequest(
        uint256 indexed id,
        address indexed from,
        Functions functionId,
        bytes32 firstArg,
        bytes32 secondArg,
        bytes32 thirdArg
    );
    event ExecuteRequestSuccess(
        uint256 indexed id,
        address indexed from,
        Functions functionId,
        bytes32 firstArg,
        bytes32 secondArg,
        bytes32 thirdArg
    );
    event ExecuteRequestFailure(
        uint256 indexed id,
        address indexed from,
        Functions functionId,
        bytes32 firstArg,
        bytes32 secondArg,
        bytes32 thirdArg
    );
    event ClearRequest();

    event AddAdmin(address indexed admin);
    event DeleteAdmin(address indexed admin);
    event UpdateRequirement(uint256 requirement);
    event WithdrawLockupStaking(address indexed to, uint256 value);
    event ApproveStakingWithdrawal(uint256 approvedWithdrawalId, address to, uint256 value, uint256 withdrawableFrom);
    event CancelApprovedStakingWithdrawal(uint256 approvedWithdrawalId, address to, uint256 value);
    event UpdateRewardAddress(address rewardAddress);

    event StakeKlay(address from, uint256 value);
    event WithdrawApprovedStaking(uint256 approvedWithdrawalId, address to, uint256 value);

    //AddressBook event
    event ReviseRewardAddress(address cnNodeId, address prevRewardAddress, address curRewardAddress);

    /*
     *  Constants
     */
    uint256 public constant MAX_ADMIN = 50;
    string public constant CONTRACT_TYPE = "CnStakingContract";
    uint256 public constant VERSION = 1;
    address public constant ADDRESS_BOOK_ADDRESS = 0x0000000000000000000000000000000000000400;
    uint256 public constant ONE_WEEK = 1 weeks;

    /*
     *  Enums
     */
    enum RequestState {
        Unknown,
        NotConfirmed,
        Executed,
        ExecutionFailed,
        Canceled
    }
    enum Functions {
        Unknown,
        AddAdmin,
        DeleteAdmin,
        UpdateRequirement,
        ClearRequest,
        WithdrawLockupStaking,
        ApproveStakingWithdrawal,
        CancelApprovedStakingWithdrawal,
        UpdateRewardAddress
    }
    enum WithdrawalStakingState {
        Unknown,
        Transferred,
        Canceled
    }

    /*
     *  Storage
     */
    address[] private adminList;
    uint256 public requirement;
    mapping(address => bool) private isAdmin;
    uint256 public lastClearedId;

    uint256 public requestCount;
    mapping(uint256 => Request) private requestMap;
    struct Request {
        Functions functionId;
        bytes32 firstArg;
        bytes32 secondArg;
        bytes32 thirdArg;
        address requestProposer;
        address[] confirmers;
        RequestState state;
    }

    address public contractValidator;
    bool public isInitialized;
    struct LockupConditions {
        uint256[] unlockTime;
        uint256[] unlockAmount;
        bool allReviewed;
        uint256 reviewedCount;
        mapping(address => bool) reviewedAdmin;
    }
    LockupConditions public lockupConditions;
    uint256 public initialLockupStaking;
    uint256 public remainingLockupStaking;
    address public nodeId;
    address public rewardAddress;

    uint256 public staking;
    uint256 public withdrawalRequestCount;
    mapping(uint256 => WithdrawalRequest) private withdrawalRequestMap;
    struct WithdrawalRequest {
        address payable to;
        uint256 value;
        uint256 withdrawableFrom;
        WithdrawalStakingState state;
    }

    /*
     *  Modifiers
     */
    modifier onlyMultisigTx() {
        require(msg.sender == address(this), "Not a multisig-transaction.");
        _;
    }

    modifier onlyAdmin(address _admin) {
        require(isAdmin[_admin], "Address is not admin.");
        _;
    }

    modifier adminDoesNotExist(address _admin) {
        require(!isAdmin[_admin], "Admin already exists.");
        _;
    }

    modifier notNull(address _address) {
        require(_address != address(0), "Address is null");
        _;
    }

    modifier notConfirmedRequest(uint256 _id) {
        require(requestMap[_id].state == RequestState.NotConfirmed, "Must be at not-confirmed state.");
        _;
    }

    modifier validRequirement(uint256 _adminCount, uint256 _requirement) {
        require(
            _adminCount <= MAX_ADMIN && _requirement <= _adminCount && _requirement != 0 && _adminCount != 0,
            "Invalid requirement."
        );
        _;
    }

    modifier beforeInit() {
        require(isInitialized == false, "Contract has been initialized.");
        _;
    }

    modifier afterInit() {
        require(isInitialized == true, "Contract is not initialized.");
        _;
    }

    /*
     *  Constructor
     */

    constructor(
        address _contractValidator,
        address _nodeId,
        address _rewardAddress,
        address[] memory _cnAdminlist,
        uint256 _requirement,
        uint256[] memory _unlockTime,
        uint256[] memory _unlockAmount
    ) validRequirement(_cnAdminlist.length, _requirement) notNull(_nodeId) notNull(_rewardAddress) {
        require(_contractValidator != address(0), "Validator is null.");
        isAdmin[_contractValidator] = true;
        for (uint256 i = 0; i < _cnAdminlist.length; i++) {
            require(!isAdmin[_cnAdminlist[i]] && _cnAdminlist[i] != address(0), "Address is null or not unique.");
            isAdmin[_cnAdminlist[i]] = true;
        }

        require(
            _unlockTime.length != 0 && _unlockAmount.length != 0 && _unlockTime.length == _unlockAmount.length,
            "Invalid unlock time and amount."
        );
        uint256 unlockTime = block.timestamp;

        for (uint256 i = 0; i < _unlockAmount.length; i++) {
            require(unlockTime < _unlockTime[i], "Unlock time is not in ascending order.");
            require(_unlockAmount[i] > 0, "Amount is not positive number.");
            unlockTime = _unlockTime[i];
        }

        contractValidator = _contractValidator;
        nodeId = _nodeId;
        rewardAddress = _rewardAddress;
        adminList = _cnAdminlist;
        requirement = _requirement;
        lockupConditions.unlockTime = _unlockTime;
        lockupConditions.unlockAmount = _unlockAmount;

        isInitialized = false;
        emit DeployContract(
            CONTRACT_TYPE,
            _contractValidator,
            _nodeId,
            _rewardAddress,
            _cnAdminlist,
            _requirement,
            _unlockTime,
            _unlockAmount
        );
    }

    function reviewInitialConditions() external onlyAdmin(msg.sender) beforeInit {
        require(lockupConditions.reviewedAdmin[msg.sender] == false, "Msg.sender already reviewed.");

        lockupConditions.reviewedAdmin[msg.sender] = true;
        lockupConditions.reviewedCount = lockupConditions.reviewedCount.add(1);

        emit ReviewInitialConditions(msg.sender);

        if (lockupConditions.reviewedCount == adminList.length + 1) {
            lockupConditions.allReviewed = true;
            emit CompleteReviewInitialConditions();
        }
    }

    function depositLockupStakingAndInit() external payable beforeInit {
        uint256 requiredStakingAmount;
        uint256 cnt = lockupConditions.unlockAmount.length;
        for (uint256 i = 0; i < cnt; i++) {
            requiredStakingAmount = requiredStakingAmount.add(lockupConditions.unlockAmount[i]);
        }
        require(lockupConditions.allReviewed == true, "Reviewing is not finished.");
        require(msg.value == requiredStakingAmount, "Value does not match.");

        isAdmin[contractValidator] = false;
        delete contractValidator;

        initialLockupStaking = requiredStakingAmount;
        remainingLockupStaking = requiredStakingAmount;
        isInitialized = true;
        emit DepositLockupStakingAndInit(msg.sender, msg.value);
    }

    /*
     *  Submit multisig function request
     */

    /// @notice submit a request to add new admin at consensus node (multi-sig operation)
    /// @param _admin new admin address to be added
    function submitAddAdmin(
        address _admin
    )
        external
        afterInit
        adminDoesNotExist(_admin)
        notNull(_admin)
        onlyAdmin(msg.sender)
        validRequirement(adminList.length.add(1), requirement)
    {
        uint256 id = requestCount;
        submitRequest(id, Functions.AddAdmin, bytes32(uint256(uint160(_admin)) << 96), 0, 0);
        confirmRequest(
            id,
            requestMap[id].functionId,
            requestMap[id].firstArg,
            requestMap[id].secondArg,
            requestMap[id].thirdArg
        );
    }

    /// @notice submit a request to delete an admin at consensus node (multi-sig operation)
    /// @param _admin address of the admin to be deleted
    function submitDeleteAdmin(
        address _admin
    )
        external
        afterInit
        onlyAdmin(_admin)
        notNull(_admin)
        onlyAdmin(msg.sender)
        validRequirement(adminList.length.sub(1), requirement)
    {
        uint256 id = requestCount;
        submitRequest(id, Functions.DeleteAdmin, bytes32(uint256(uint160(_admin)) << 96), 0, 0);
        confirmRequest(
            id,
            requestMap[id].functionId,
            requestMap[id].firstArg,
            requestMap[id].secondArg,
            requestMap[id].thirdArg
        );
    }

    /// @notice submit a request to update the confirmation threshold (multi-sig operation)
    /// @param _requirement new confirmation threshold
    function submitUpdateRequirement(
        uint256 _requirement
    ) external afterInit onlyAdmin(msg.sender) validRequirement(adminList.length, _requirement) {
        require(_requirement != requirement, "Invalid value");
        uint256 id = requestCount;
        submitRequest(id, Functions.UpdateRequirement, bytes32(_requirement), 0, 0);
        confirmRequest(
            id,
            requestMap[id].functionId,
            requestMap[id].firstArg,
            requestMap[id].secondArg,
            requestMap[id].thirdArg
        );
    }

    /// @notice submit a request to clear all unfinalized request (multi-sig operation)
    function submitClearRequest() external afterInit onlyAdmin(msg.sender) {
        uint256 id = requestCount;
        submitRequest(id, Functions.ClearRequest, 0, 0, 0);
        confirmRequest(
            id,
            requestMap[id].functionId,
            requestMap[id].firstArg,
            requestMap[id].secondArg,
            requestMap[id].thirdArg
        );
    }

    function submitWithdrawLockupStaking(
        address _to,
        uint256 _value
    ) external afterInit notNull(_to) onlyAdmin(msg.sender) {
        uint256 withdrawableStakingAmount;
        (, , , , withdrawableStakingAmount) = getLockupStakingInfo();
        require(_value > 0 && _value <= withdrawableStakingAmount, "Invalid value.");

        uint256 id = requestCount;
        submitRequest(id, Functions.WithdrawLockupStaking, bytes32(uint256(uint160(_to)) << 96), bytes32(_value), 0);
        confirmRequest(
            id,
            requestMap[id].functionId,
            requestMap[id].firstArg,
            requestMap[id].secondArg,
            requestMap[id].thirdArg
        );
    }

    /// @notice submit a request to withdraw staked KLAY (multi-sig operation).
    ///         7 days after "approveStakingWithdrawal" has been requested,
    ///         admins can call this function for actual withdrawal for another 7-day period.
    ///         If the admin doesn't withraw KLAY for that 7-day period, it expires.
    /// @param _to target address to receive KLAY
    /// @param _value withdrawl amount of KLAY
    function submitApproveStakingWithdrawal(
        address _to,
        uint256 _value
    ) external afterInit notNull(_to) onlyAdmin(msg.sender) {
        require(_value > 0 && _value <= staking, "Invalid value.");
        uint256 id = requestCount;
        submitRequest(id, Functions.ApproveStakingWithdrawal, bytes32(uint256(uint160(_to)) << 96), bytes32(_value), 0);
        confirmRequest(
            id,
            requestMap[id].functionId,
            requestMap[id].firstArg,
            requestMap[id].secondArg,
            requestMap[id].thirdArg
        );
    }

    /// @notice submit a request to cancel KLAY withdrawl request (multi-sig operation).
    /// @param _approvedWithdrawalId the withdrawal ID to cancel. The ID is acquired at the event log of ApproveStakingWithdrawal
    function submitCancelApprovedStakingWithdrawal(
        uint256 _approvedWithdrawalId
    ) external afterInit onlyAdmin(msg.sender) {
        require(withdrawalRequestMap[_approvedWithdrawalId].to != address(0), "Withdrawal request does not exist.");
        require(withdrawalRequestMap[_approvedWithdrawalId].state == WithdrawalStakingState.Unknown, "Invalid state.");

        uint256 id = requestCount;
        submitRequest(id, Functions.CancelApprovedStakingWithdrawal, bytes32(_approvedWithdrawalId), 0, 0);
        confirmRequest(
            id,
            requestMap[id].functionId,
            requestMap[id].firstArg,
            requestMap[id].secondArg,
            requestMap[id].thirdArg
        );
    }

    /// @notice submit a request to update the reward address of consensus node (multi-sig operation).
    /// @param _rewardAddress new reward address
    function submitUpdateRewardAddress(
        address _rewardAddress
    ) external afterInit notNull(_rewardAddress) onlyAdmin(msg.sender) {
        uint256 id = requestCount;
        submitRequest(id, Functions.UpdateRewardAddress, bytes32(uint256(uint160(_rewardAddress)) << 96), 0, 0);
        confirmRequest(
            id,
            requestMap[id].functionId,
            requestMap[id].firstArg,
            requestMap[id].secondArg,
            requestMap[id].thirdArg
        );
    }

    /*
     *  Confirm and revoke confirmation
     */
    /// @notice after requesting of proposer, other admin confirm the request by confirmRequest
    /// @param _id the request ID. It can be obtained by submitRequest event
    /// @param _functionId the function ID of the request. It can be obtained by submitRequest event or getRequestInfo getter function
    /// @param _firstArg the first argument of the request. It can be obtained by submitRequest event or getRequestInfo getter function
    /// @param _secondArg the second argument of the request. If there is no second argument, then it should be 0. It can be obtained by submitRequest event or getRequestInfo getter function
    /// @param _thirdArg the third argument of the request. If there is no second argument, then it should be 0. It can be obtained by submitRequest event or getRequestInfo getter function
    function confirmRequest(
        uint256 _id,
        Functions _functionId,
        bytes32 _firstArg,
        bytes32 _secondArg,
        bytes32 _thirdArg
    ) public notConfirmedRequest(_id) onlyAdmin(msg.sender) {
        bool hasConfirmed = false;
        uint256 confirmersCnt = requestMap[_id].confirmers.length;
        for (uint256 i = 0; i < confirmersCnt; i++) {
            if (msg.sender == requestMap[_id].confirmers[i]) {
                hasConfirmed = true;
                break;
            }
        }
        require(!hasConfirmed, "Msg.sender already confirmed.");
        require(
            requestMap[_id].functionId == _functionId &&
                requestMap[_id].firstArg == _firstArg &&
                requestMap[_id].secondArg == _secondArg &&
                requestMap[_id].thirdArg == _thirdArg,
            "Function id and arguments do not match."
        );

        requestMap[_id].confirmers.push(msg.sender);

        address[] memory confirmers = requestMap[_id].confirmers;
        emit ConfirmRequest(_id, msg.sender, _functionId, _firstArg, _secondArg, _thirdArg, confirmers);

        if (checkQuorum(_id)) {
            executeRequest(_id);
        }
    }

    /// @notice revoking confirmation of each admin. If the admin is proposer, then the request will be cancled regardless of confirmation of other admins.
    /// @param _id the request ID. It can be obtained by submitRequest event
    /// @param _functionId the function ID of the request. It can be obtained by submitRequest event or getRequestInfo getter function
    /// @param _firstArg the first argument of the request. It can be obtained by submitRequest event or getRequestInfo getter function
    /// @param _secondArg the second argument of the request. If there is no second argument, then it should be 0. It can be obtained by submitRequest event or getRequestInfo getter function
    /// @param _thirdArg the third argument of the request. If there is no second argument, then it should be 0. It can be obtained by submitRequest event or getRequestInfo getter function
    function revokeConfirmation(
        uint256 _id,
        Functions _functionId,
        bytes32 _firstArg,
        bytes32 _secondArg,
        bytes32 _thirdArg
    ) external notConfirmedRequest(_id) onlyAdmin(msg.sender) {
        bool hasConfirmed = false;
        uint256 confirmersCnt = requestMap[_id].confirmers.length;
        for (uint256 i = 0; i < confirmersCnt; i++) {
            if (msg.sender == requestMap[_id].confirmers[i]) {
                hasConfirmed = true;
                break;
            }
        }
        require(hasConfirmed, "Msg.sender has not confirmed.");
        require(
            requestMap[_id].functionId == _functionId &&
                requestMap[_id].firstArg == _firstArg &&
                requestMap[_id].secondArg == _secondArg &&
                requestMap[_id].thirdArg == _thirdArg,
            "Function id and arguments do not match."
        );

        revokeHandler(_id);
    }

    // this function separated from revokeConfirmation function because of 'stack too deep' issue of solidity
    function revokeHandler(uint256 _id) private {
        if (requestMap[_id].requestProposer == msg.sender) {
            requestMap[_id].state = RequestState.Canceled;
            emit CancelRequest(
                _id,
                msg.sender,
                requestMap[_id].functionId,
                requestMap[_id].firstArg,
                requestMap[_id].secondArg,
                requestMap[_id].thirdArg
            );
        } else {
            deleteFromConfirmerList(_id, msg.sender);
            emit RevokeConfirmation(
                _id,
                msg.sender,
                requestMap[_id].functionId,
                requestMap[_id].firstArg,
                requestMap[_id].secondArg,
                requestMap[_id].thirdArg,
                requestMap[_id].confirmers
            );
        }
    }

    /*
     *  Multisig functions
     */
    function addAdmin(
        address _admin
    ) external onlyMultisigTx adminDoesNotExist(_admin) validRequirement(adminList.length.add(1), requirement) {
        isAdmin[_admin] = true;
        adminList.push(_admin);
        clearRequest();
        emit AddAdmin(_admin);
    }

    function deleteAdmin(
        address _admin
    ) external onlyMultisigTx onlyAdmin(_admin) validRequirement(adminList.length.sub(1), requirement) {
        isAdmin[_admin] = false;

        uint256 adminCnt = adminList.length;
        for (uint256 i = 0; i < adminCnt - 1; i++) {
            if (adminList[i] == _admin) {
                adminList[i] = adminList[adminCnt - 1];
                break;
            }
        }
        adminList.pop();
        clearRequest();
        emit DeleteAdmin(_admin);
    }

    function updateRequirement(
        uint256 _requirement
    ) external onlyMultisigTx validRequirement(adminList.length, _requirement) {
        requirement = _requirement;
        clearRequest();
        emit UpdateRequirement(_requirement);
    }

    function clearRequest() public onlyMultisigTx {
        for (uint256 i = lastClearedId; i < requestCount; i++) {
            if (requestMap[i].state == RequestState.NotConfirmed) {
                requestMap[i].state = RequestState.Canceled;
            }
        }
        lastClearedId = requestCount;
        emit ClearRequest();
    }

    function withdrawLockupStaking(address payable _to, uint256 _value) external onlyMultisigTx {
        uint256 withdrawableStakingAmount;
        (, , , , withdrawableStakingAmount) = getLockupStakingInfo();
        require(withdrawableStakingAmount >= _value, "Value is not withdrawable.");
        remainingLockupStaking = remainingLockupStaking.sub(_value);

        _to.transfer(_value);
        emit WithdrawLockupStaking(_to, _value);
    }

    function approveStakingWithdrawal(address payable _to, uint256 _value) external onlyMultisigTx {
        require(_value <= staking, "Value is not withdrawable.");
        uint256 approvedWithdrawalId = withdrawalRequestCount;
        withdrawalRequestMap[approvedWithdrawalId] = WithdrawalRequest({
            to: _to,
            value: _value,
            withdrawableFrom: block.timestamp + ONE_WEEK,
            state: WithdrawalStakingState.Unknown
        });
        withdrawalRequestCount = withdrawalRequestCount.add(1);
        emit ApproveStakingWithdrawal(approvedWithdrawalId, _to, _value, block.timestamp + ONE_WEEK);
    }

    function cancelApprovedStakingWithdrawal(uint256 _approvedWithdrawalId) external onlyMultisigTx {
        require(withdrawalRequestMap[_approvedWithdrawalId].to != address(0), "Withdrawal request does not exist.");
        require(withdrawalRequestMap[_approvedWithdrawalId].state == WithdrawalStakingState.Unknown, "Invalid state.");

        withdrawalRequestMap[_approvedWithdrawalId].state = WithdrawalStakingState.Canceled;
        emit CancelApprovedStakingWithdrawal(
            _approvedWithdrawalId,
            withdrawalRequestMap[_approvedWithdrawalId].to,
            withdrawalRequestMap[_approvedWithdrawalId].value
        );
    }

    function updateRewardAddress(address _rewardAddress) external onlyMultisigTx {
        rewardAddress = _rewardAddress;
        AddressBookInterface(ADDRESS_BOOK_ADDRESS).reviseRewardAddress(_rewardAddress);
        emit UpdateRewardAddress(rewardAddress);
    }

    /*
     * Public functions
     */
    /// @notice stake KLAY
    function stakeKlay() external payable afterInit {
        require(msg.value > 0, "Invalid amount.");
        staking = staking.add(msg.value);
        emit StakeKlay(msg.sender, msg.value);
    }

    /// @notice stake KLAY fallback function
    receive() external payable afterInit {
        require(msg.value > 0, "Invalid amount.");
        staking = staking.add(msg.value);
        emit StakeKlay(msg.sender, msg.value);
    }

    /// @notice 7 days after "approveStakingWithdrawal" has been requested, admins can call this function for actual withdrawal. However, it's only available for 7 days
    /// @param _approvedWithdrawalId the withdrawal ID to excute. The ID is acquired at the event log of ApproveStakingWithdrawal
    function withdrawApprovedStaking(uint256 _approvedWithdrawalId) external onlyAdmin(msg.sender) {
        require(withdrawalRequestMap[_approvedWithdrawalId].to != address(0), "Withdrawal request does not exist.");
        require(withdrawalRequestMap[_approvedWithdrawalId].state == WithdrawalStakingState.Unknown, "Invalid state.");
        require(withdrawalRequestMap[_approvedWithdrawalId].value <= staking, "Value is not withdrawable.");
        require(
            block.timestamp >= withdrawalRequestMap[_approvedWithdrawalId].withdrawableFrom,
            "Not withdrawable yet."
        );
        if (block.timestamp >= withdrawalRequestMap[_approvedWithdrawalId].withdrawableFrom + ONE_WEEK) {
            withdrawalRequestMap[_approvedWithdrawalId].state = WithdrawalStakingState.Canceled;
            emit CancelApprovedStakingWithdrawal(
                _approvedWithdrawalId,
                withdrawalRequestMap[_approvedWithdrawalId].to,
                withdrawalRequestMap[_approvedWithdrawalId].value
            );
        } else {
            staking = staking.sub(withdrawalRequestMap[_approvedWithdrawalId].value);
            withdrawalRequestMap[_approvedWithdrawalId].state = WithdrawalStakingState.Transferred;
            withdrawalRequestMap[_approvedWithdrawalId].to.transfer(withdrawalRequestMap[_approvedWithdrawalId].value);
            emit WithdrawApprovedStaking(
                _approvedWithdrawalId,
                withdrawalRequestMap[_approvedWithdrawalId].to,
                withdrawalRequestMap[_approvedWithdrawalId].value
            );
        }
    }

    /*
     * Private functions
     */
    /// @dev
    function deleteFromConfirmerList(uint256 _id, address _admin) private {
        uint256 confirmersCnt = requestMap[_id].confirmers.length;
        for (uint256 i = 0; i < confirmersCnt; i++) {
            if (_admin == requestMap[_id].confirmers[i]) {
                if (i != confirmersCnt - 1) {
                    requestMap[_id].confirmers[i] = requestMap[_id].confirmers[confirmersCnt - 1];
                }

                requestMap[_id].confirmers.pop();
                break;
            }
        }
    }

    function submitRequest(
        uint256 _id,
        Functions _functionId,
        bytes32 _firstArg,
        bytes32 _secondArg,
        bytes32 _thirdArg
    ) private {
        requestMap[_id] = Request({
            functionId: _functionId,
            firstArg: _firstArg,
            secondArg: _secondArg,
            thirdArg: _thirdArg,
            requestProposer: msg.sender,
            confirmers: new address[](0),
            state: RequestState.NotConfirmed
        });
        emit SubmitRequest(_id, msg.sender, _functionId, _firstArg, _secondArg, _thirdArg);

        requestCount = requestCount.add(1);
    }

    function executeRequest(uint256 _id) private {
        bool executed = false;
        if (requestMap[_id].functionId == Functions.AddAdmin) {
            //bytes4(keccak256("addAdmin(address)")) => 0x70480275
            (executed, ) = address(this).call(
                abi.encode(0x70480275, address(uint160(uint256(requestMap[_id].firstArg))))
            );
        }

        if (requestMap[_id].functionId == Functions.DeleteAdmin) {
            //bytes4(keccak256("deleteAdmin(address)")) => 0x27e1f7df
            (executed, ) = address(this).call(
                abi.encode(0x27e1f7df, address(uint160(uint256(requestMap[_id].firstArg))))
            );
        }

        if (requestMap[_id].functionId == Functions.UpdateRequirement) {
            //bytes4(keccak256("updateRequirement(uint256)")) => 0xc47afb3a
            (executed, ) = address(this).call(
                abi.encode(0xc47afb3a, address(uint160(uint256(requestMap[_id].firstArg))))
            );
        }

        if (requestMap[_id].functionId == Functions.ClearRequest) {
            //bytes4(keccak256("clearRequest()")) => 0x4f97638f
            (executed, ) = address(this).call(abi.encode(0x4f97638f));
        }

        if (requestMap[_id].functionId == Functions.WithdrawLockupStaking) {
            //bytes4(keccak256("withdrawLockupStaking(address,uint256)")) => 0x505ebed4
            (executed, ) = address(this).call(
                abi.encode(
                    0x505ebed4,
                    address(uint160(uint256(requestMap[_id].firstArg))),
                    uint256(requestMap[_id].secondArg)
                )
            );
        }

        if (requestMap[_id].functionId == Functions.ApproveStakingWithdrawal) {
            //bytes4(keccak256("approveStakingWithdrawal(address,uint256)")) => 0x5df8b09a
            (executed, ) = address(this).call(
                abi.encode(
                    0x5df8b09a,
                    address(uint160(uint256(requestMap[_id].firstArg))),
                    uint256(requestMap[_id].secondArg)
                )
            );
        }

        if (requestMap[_id].functionId == Functions.CancelApprovedStakingWithdrawal) {
            //bytes4(keccak256("cancelApprovedStakingWithdrawal(uint256)")) => 0xc804b115
            (executed, ) = address(this).call(
                abi.encode(0xc804b115, address(uint160(uint256(requestMap[_id].firstArg))))
            );
        }

        if (requestMap[_id].functionId == Functions.UpdateRewardAddress) {
            //bytes4(keccak256("updateRewardAddress(address)")) => 0x944dd5a2
            (executed, ) = address(this).call(
                abi.encode(0x944dd5a2, address(uint160(uint256(requestMap[_id].firstArg))))
            );
        }

        if (executed) {
            requestMap[_id].state = RequestState.Executed;
            emit ExecuteRequestSuccess(
                _id,
                msg.sender,
                requestMap[_id].functionId,
                requestMap[_id].firstArg,
                requestMap[_id].secondArg,
                requestMap[_id].thirdArg
            );
        } else {
            requestMap[_id].state = RequestState.ExecutionFailed;
            emit ExecuteRequestFailure(
                _id,
                msg.sender,
                requestMap[_id].functionId,
                requestMap[_id].firstArg,
                requestMap[_id].secondArg,
                requestMap[_id].thirdArg
            );
        }
    }

    function checkQuorum(uint256 _id) private view returns (bool) {
        return (requestMap[_id].confirmers.length >= requirement);
    }

    /*
     * Getter functions
     */
    /// @dev
    function getReviewers() external view beforeInit returns (address[] memory) {
        address[] memory reviewers = new address[](lockupConditions.reviewedCount);
        uint256 id = 0;
        if (lockupConditions.reviewedAdmin[contractValidator] == true) {
            reviewers[id] = contractValidator;
            id++;
        }
        for (uint256 i = 0; i < adminList.length; i++) {
            if (lockupConditions.reviewedAdmin[adminList[i]] == true) {
                reviewers[id] = adminList[i];
                id++;
            }
        }
        return reviewers;
    }

    /// @notice Queries for request id that matches entered state
    /// @param _from beginning index
    /// @param _to last index (if 0 or greater than total request count, it loops the whole list)
    /// @param _state request state
    /// @return uint256[] request IDs satisfying the conditions
    function getRequestIds(uint256 _from, uint256 _to, RequestState _state) external view returns (uint256[] memory) {
        uint256 lastIndex = _to;
        if (_to == 0 || _to >= requestCount) {
            lastIndex = requestCount;
        }
        require(lastIndex >= _from);

        uint256 cnt = 0;
        uint256 i;

        for (i = _from; i < lastIndex; i++) {
            if (requestMap[i].state == _state) {
                cnt += 1;
            }
        }
        uint256[] memory requestIds = new uint256[](cnt);
        cnt = 0;
        for (i = _from; i < lastIndex; i++) {
            if (requestMap[i].state == _state) {
                requestIds[cnt] = i;
                cnt += 1;
            }
        }
        return requestIds;
    }

    /// @notice get details of a request
    /// @param _id request ID
    /// @return function ID, first argument, second argument, third argument, request proposer, confirmers of the request, state of the request
    function getRequestInfo(
        uint256 _id
    ) external view returns (Functions, bytes32, bytes32, bytes32, address, address[] memory, RequestState) {
        return (
            requestMap[_id].functionId,
            requestMap[_id].firstArg,
            requestMap[_id].secondArg,
            requestMap[_id].thirdArg,
            requestMap[_id].requestProposer,
            requestMap[_id].confirmers,
            requestMap[_id].state
        );
    }

    function getLockupStakingInfo()
        public
        view
        afterInit
        returns (uint256[] memory, uint256[] memory, uint256, uint256, uint256)
    {
        uint256 currentTime = block.timestamp;
        uint256 unlockedAmount = 0;

        uint256 cnt = lockupConditions.unlockTime.length;
        for (uint256 i = 0; i < cnt; i++) {
            if (currentTime > lockupConditions.unlockTime[i]) {
                unlockedAmount = unlockedAmount.add(lockupConditions.unlockAmount[i]);
            }
        }
        uint256 amountWithdrawn = initialLockupStaking.sub(remainingLockupStaking);
        uint256 withdrawableLockupStaking = unlockedAmount.sub(amountWithdrawn);

        return (
            lockupConditions.unlockTime,
            lockupConditions.unlockAmount,
            initialLockupStaking,
            remainingLockupStaking,
            withdrawableLockupStaking
        );
    }

    /// @notice loops withdrawalRequestMap and returns aprroved withdrawal ids
    /// @param _from beginning index
    /// @param _to last index (if 0 or greater than total request count, it loops the whole list)
    /// @param _state withdrawal staking state
    /// @return withdrawal IDs satisfying the conditions
    function getApprovedStakingWithdrawalIds(
        uint256 _from,
        uint256 _to,
        WithdrawalStakingState _state
    ) external view returns (uint256[] memory) {
        uint256 lastIndex = _to;
        if (_to == 0 || _to >= withdrawalRequestCount) {
            lastIndex = withdrawalRequestCount;
        }
        require(lastIndex >= _from, "Invalid index.");

        uint256 cnt = 0;
        uint256 i;

        for (i = _from; i < lastIndex; i++) {
            if (withdrawalRequestMap[i].state == _state) {
                cnt += 1;
            }
        }
        uint256[] memory approvedWithdrawalIds = new uint256[](cnt);
        cnt = 0;
        for (i = _from; i < lastIndex; i++) {
            if (withdrawalRequestMap[i].state == _state) {
                approvedWithdrawalIds[cnt] = i;
                cnt += 1;
            }
        }
        return approvedWithdrawalIds;
    }

    /// @notice get details of approved staking withdrawal
    /// @param _index staking withdrawal ID
    /// @return withdrawal target address, wthdrawal KLAY value, time when it becomes available, withdrawal request state
    function getApprovedStakingWithdrawalInfo(
        uint256 _index
    ) external view returns (address, uint256, uint256, WithdrawalStakingState) {
        return (
            withdrawalRequestMap[_index].to,
            withdrawalRequestMap[_index].value,
            withdrawalRequestMap[_index].withdrawableFrom,
            withdrawalRequestMap[_index].state
        );
    }

    function getState()
        external
        view
        returns (address, address, address, address[] memory, uint256, uint256[] memory, uint256[] memory, bool, bool)
    {
        return (
            contractValidator,
            nodeId,
            rewardAddress,
            adminList,
            requirement,
            lockupConditions.unlockTime,
            lockupConditions.unlockAmount,
            lockupConditions.allReviewed,
            isInitialized
        );
    }
}

interface AddressBookInterface {
    function reviseRewardAddress(address) external;
}

pragma solidity =0.8.18;

abstract contract CNStakingInterface {
    enum WithdrawalRequestState {
        Unknown,
        Transferred,
        Cancelled
    }

    function withdrawalRequestTTL() public view virtual returns (uint256);

    function withdrawalRequestInfo(
        uint256 withdrawalRequestId
    ) public view virtual returns (uint256 amount, uint256 withdrawableFrom, WithdrawalRequestState state);

    function _cnStaking() internal view virtual returns (address);

    function _acceptRewardAddress(address cnStakingAddress) internal virtual;

    function _nextWithdrawalRequestId() internal virtual returns (uint256);

    function _submitWithdrawalRequest(uint256 amount) internal virtual;

    function _cancelWithdrawal(uint256 withdrawalRequestId) internal virtual;

    function _claimWithdrawal(uint256 withdrawalRequestId) internal virtual;

    function _stake(uint256 amount) internal virtual;

    function _stakedAmount() internal view virtual returns (uint256);

    function _unstakingAmount() internal view virtual returns (uint256);
}

pragma solidity =0.8.18;

/**
 * @dev
 *
 * Migration plan for `-> CNStakedKLAY(CnStakingContract)`:
 * 1. Call CnStakingContract.submitUpdateRequirement(1)
 * 1. Call CnStakingContract.submitApproveStakingWithdrawal(ADMIN, CnStakingContract.staking())
 * 1. Wait for CnStakingContract.ONE_WEEK()
 * 1. Call CnStakingContract.withdrawStaking()
 * 1. Within Klaytn block snapshot period:
 *   1. Deploy cn1 = CNStakedKLAY(CnStakingContract)
 *   1. Call CnStakingContract.submitAddAdmin(cn1.address)
 *   1. Call CnStakingContract.submitUpdateRewardAddress(cn1.address)
 *   1. Call cn1.stake()
 *
 * Migration plan for `CNStakedKLAY(CnStakingContract) -> CNStakedKLAY(CnStakingV2)`:
 * 1. Call CnStakingV2.submitUpdateRequirement(1)
 * 1. Call cn1.unstakeAll()
 * 1. Wait for CnStakingContract.ONE_WEEK()
 * 1. Call cn1.claim()
 * 1. Within Klaytn block snapshot period
 *   1. Deploy cn2 = CNStakedKLAY(CnStakingV2)
 *   1. Call CnStakingV2.submitAddAdmin(cn2.address)
 *   1. Call CnStakingV2.submitUpdateRewardAddress(cn2.address)
 *   1. Call cn2.stake()
 */
abstract contract CNStakingV1Interface is CNStakingInterface {
    CnStakingContract public immutable cnStaking;
    uint256 private _unstaking;

    constructor(CnStakingContract newCnStaking) {
        cnStaking = newCnStaking;
    }

    function withdrawalRequestTTL() public view virtual override returns (uint256) {
        return cnStaking.ONE_WEEK();
    }

    function withdrawalRequestInfo(
        uint256 withdrawalRequestId
    ) public view virtual override returns (uint256 amount, uint256 withdrawableFrom, WithdrawalRequestState state) {
        CnStakingContract.WithdrawalStakingState _state;
        (, amount, withdrawableFrom, _state) = cnStaking.getApprovedStakingWithdrawalInfo(withdrawalRequestId);

        if (_state == CnStakingContract.WithdrawalStakingState.Unknown) {
            state = WithdrawalRequestState.Unknown;
        } else if (_state == CnStakingContract.WithdrawalStakingState.Transferred) {
            state = WithdrawalRequestState.Transferred;
        } else if (_state == CnStakingContract.WithdrawalStakingState.Canceled) {
            state = WithdrawalRequestState.Cancelled;
        }
    }

    function _cnStaking() internal view override returns (address) {
        return address(cnStaking);
    }

    function _acceptRewardAddress(address cnStakingAddress) internal virtual override {
        // CNStakingV1 does not mandate to accept reward address.
    }

    function _nextWithdrawalRequestId() internal view virtual override returns (uint256) {
        return cnStaking.withdrawalRequestCount();
    }

    function _increaseUnstakingAmount(uint256 amount) internal virtual {
        _unstaking += amount;
    }

    function _decreaseUnstakingAmount(uint256 amount) internal virtual {
        _unstaking -= amount;
    }

    function _submitWithdrawalRequest(uint256 amount) internal virtual override {
        _increaseUnstakingAmount(amount);

        cnStaking.submitApproveStakingWithdrawal(address(this), amount);
    }

    function _cancelWithdrawal(uint256 withdrawalRequestId) internal virtual override {
        uint256 amount;
        (amount, , ) = withdrawalRequestInfo(withdrawalRequestId);
        _decreaseUnstakingAmount(amount);

        cnStaking.submitCancelApprovedStakingWithdrawal(withdrawalRequestId);
    }

    function _claimWithdrawal(uint256 withdrawalRequestId) internal virtual override {
        uint256 amount;
        (amount, , ) = withdrawalRequestInfo(withdrawalRequestId);
        _decreaseUnstakingAmount(amount);

        cnStaking.withdrawApprovedStaking(withdrawalRequestId);
    }

    function _stake(uint256 amount) internal virtual override {
        // slither-disable-next-line arbitrary-send-eth
        cnStaking.stakeKlay{value: amount}();
    }

    function _stakedAmount() internal view virtual override returns (uint256) {
        return cnStaking.staking();
    }

    function _unstakingAmount() internal view virtual override returns (uint256 unstakingAmount) {
        /*
    // Following code could be more accurate,
    // but it is too expensive to call due to unbound loop.
    // Therefore, we use the cached value `_unstaking` instead.
    // That means, no-one should directly interact with CnStakingContract.

    uint256 lockupPeriod = withdrawalRequestTTL();

    uint256 amount;
    uint256 withdrawableFrom;
    CnStakingContract.WithdrawalStakingState _state;

    for (uint256 i = _nextWithdrawalRequestId(); i > 0; ) {
      unchecked {
        --i;
      }

      (, amount, withdrawableFrom, _state) = cnStaking.getApprovedStakingWithdrawalInfo(i);

      if (_state != CnStakingContract.WithdrawalStakingState.Unknown) {
        continue;
      }

      if (withdrawableFrom + lockupPeriod < block.timestamp) {
        break;
      }

      unstakingAmount += amount;
    }
    */
        return _unstaking;
    }
}

pragma solidity =0.8.18;

/**
 * @dev We need few extra ability to be enabled for testing.
 *
 * - `receive()` to be able to receive native tokens. Reward will be sent to this contract
 *   without `receive()` being invoked. However there is no easy way for us to send reward
 *   to this contract on test environment without triggering `receive()`.
 */
abstract contract CNStakingV2Interface is CNStakingV1Interface {
    constructor(CnStakingV2 newCnStaking) CNStakingV1Interface(CnStakingContract(payable(address(newCnStaking)))) {}

    function withdrawalRequestTTL() public view override returns (uint256) {
        return CnStakingV2(payable(address(cnStaking))).STAKE_LOCKUP();
    }

    function _acceptRewardAddress(address cnStakingAddress) internal virtual override {
        CnStakingV2(payable(cnStakingAddress)).acceptRewardAddress(address(this));
    }

    // we do not have to track unstaking amount since CnStakingV2 does it for us.

    function _increaseUnstakingAmount(uint256 amount) internal virtual override {}

    function _decreaseUnstakingAmount(uint256 amount) internal virtual override {}

    function _unstakingAmount() internal view override returns (uint256) {
        return CnStakingV2(payable(address(cnStaking))).unstaking();
    }
}

// OpenZeppelin Contracts v4.4.1 (utils/Context.sol)

pragma solidity ^0.8.0;

/**
 * @dev Provides information about the current execution context, including the
 * sender of the transaction and its data. While these are generally available
 * via msg.sender and msg.data, they should not be accessed in such a direct
 * manner, since when dealing with meta-transactions the account sending and
 * paying for execution may not be the actual sender (as far as an application
 * is concerned).
 *
 * This contract is only required for intermediate, library-like contracts.
 */
abstract contract Context {
    function _msgSender() internal view virtual returns (address) {
        return msg.sender;
    }

    function _msgData() internal view virtual returns (bytes calldata) {
        return msg.data;
    }
}

// OpenZeppelin Contracts (last updated v4.7.0) (access/Ownable.sol)

pragma solidity ^0.8.0;

/**
 * @dev Contract module which provides a basic access control mechanism, where
 * there is an account (an owner) that can be granted exclusive access to
 * specific functions.
 *
 * By default, the owner account will be the one that deploys the contract. This
 * can later be changed with {transferOwnership}.
 *
 * This module is used through inheritance. It will make available the modifier
 * `onlyOwner`, which can be applied to your functions to restrict their use to
 * the owner.
 */
abstract contract Ownable is Context {
    address private _owner;

    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    /**
     * @dev Initializes the contract setting the deployer as the initial owner.
     */
    constructor() {
        _transferOwnership(_msgSender());
    }

    /**
     * @dev Throws if called by any account other than the owner.
     */
    modifier onlyOwner() {
        _checkOwner();
        _;
    }

    /**
     * @dev Returns the address of the current owner.
     */
    function owner() public view virtual returns (address) {
        return _owner;
    }

    /**
     * @dev Throws if the sender is not the owner.
     */
    function _checkOwner() internal view virtual {
        require(owner() == _msgSender(), "Ownable: caller is not the owner");
    }

    /**
     * @dev Leaves the contract without owner. It will not be possible to call
     * `onlyOwner` functions anymore. Can only be called by the current owner.
     *
     * NOTE: Renouncing ownership will leave the contract without an owner,
     * thereby removing any functionality that is only available to the owner.
     */
    function renounceOwnership() public virtual onlyOwner {
        _transferOwnership(address(0));
    }

    /**
     * @dev Transfers ownership of the contract to a new account (`newOwner`).
     * Can only be called by the current owner.
     */
    function transferOwnership(address newOwner) public virtual onlyOwner {
        require(newOwner != address(0), "Ownable: new owner is the zero address");
        _transferOwnership(newOwner);
    }

    /**
     * @dev Transfers ownership of the contract to a new account (`newOwner`).
     * Internal function without access restriction.
     */
    function _transferOwnership(address newOwner) internal virtual {
        address oldOwner = _owner;
        _owner = newOwner;
        emit OwnershipTransferred(oldOwner, newOwner);
    }
}

// OpenZeppelin Contracts (last updated v4.6.0) (token/ERC20/IERC20.sol)

pragma solidity ^0.8.0;

/**
 * @dev Interface of the ERC20 standard as defined in the EIP.
 */
interface IERC20 {
    /**
     * @dev Emitted when `value` tokens are moved from one account (`from`) to
     * another (`to`).
     *
     * Note that `value` may be zero.
     */
    event Transfer(address indexed from, address indexed to, uint256 value);

    /**
     * @dev Emitted when the allowance of a `spender` for an `owner` is set by
     * a call to {approve}. `value` is the new allowance.
     */
    event Approval(address indexed owner, address indexed spender, uint256 value);

    /**
     * @dev Returns the amount of tokens in existence.
     */
    function totalSupply() external view returns (uint256);

    /**
     * @dev Returns the amount of tokens owned by `account`.
     */
    function balanceOf(address account) external view returns (uint256);

    /**
     * @dev Moves `amount` tokens from the caller's account to `to`.
     *
     * Returns a boolean value indicating whether the operation succeeded.
     *
     * Emits a {Transfer} event.
     */
    function transfer(address to, uint256 amount) external returns (bool);

    /**
     * @dev Returns the remaining number of tokens that `spender` will be
     * allowed to spend on behalf of `owner` through {transferFrom}. This is
     * zero by default.
     *
     * This value changes when {approve} or {transferFrom} are called.
     */
    function allowance(address owner, address spender) external view returns (uint256);

    /**
     * @dev Sets `amount` as the allowance of `spender` over the caller's tokens.
     *
     * Returns a boolean value indicating whether the operation succeeded.
     *
     * IMPORTANT: Beware that changing an allowance with this method brings the risk
     * that someone may use both the old and the new allowance by unfortunate
     * transaction ordering. One possible solution to mitigate this race
     * condition is to first reduce the spender's allowance to 0 and set the
     * desired value afterwards:
     * https://github.com/ethereum/EIPs/issues/20#issuecomment-263524729
     *
     * Emits an {Approval} event.
     */
    function approve(address spender, uint256 amount) external returns (bool);

    /**
     * @dev Moves `amount` tokens from `from` to `to` using the
     * allowance mechanism. `amount` is then deducted from the caller's
     * allowance.
     *
     * Returns a boolean value indicating whether the operation succeeded.
     *
     * Emits a {Transfer} event.
     */
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

// OpenZeppelin Contracts v4.4.1 (token/ERC20/extensions/IERC20Metadata.sol)

pragma solidity ^0.8.0;

/**
 * @dev Interface for the optional metadata functions from the ERC20 standard.
 *
 * _Available since v4.1._
 */
interface IERC20Metadata is IERC20 {
    /**
     * @dev Returns the name of the token.
     */
    function name() external view returns (string memory);

    /**
     * @dev Returns the symbol of the token.
     */
    function symbol() external view returns (string memory);

    /**
     * @dev Returns the decimals places of the token.
     */
    function decimals() external view returns (uint8);
}

// OpenZeppelin Contracts (last updated v4.8.0) (token/ERC20/ERC20.sol)

pragma solidity ^0.8.0;

/**
 * @dev Implementation of the {IERC20} interface.
 *
 * This implementation is agnostic to the way tokens are created. This means
 * that a supply mechanism has to be added in a derived contract using {_mint}.
 * For a generic mechanism see {ERC20PresetMinterPauser}.
 *
 * TIP: For a detailed writeup see our guide
 * https://forum.openzeppelin.com/t/how-to-implement-erc20-supply-mechanisms/226[How
 * to implement supply mechanisms].
 *
 * We have followed general OpenZeppelin Contracts guidelines: functions revert
 * instead returning `false` on failure. This behavior is nonetheless
 * conventional and does not conflict with the expectations of ERC20
 * applications.
 *
 * Additionally, an {Approval} event is emitted on calls to {transferFrom}.
 * This allows applications to reconstruct the allowance for all accounts just
 * by listening to said events. Other implementations of the EIP may not emit
 * these events, as it isn't required by the specification.
 *
 * Finally, the non-standard {decreaseAllowance} and {increaseAllowance}
 * functions have been added to mitigate the well-known issues around setting
 * allowances. See {IERC20-approve}.
 */
contract ERC20 is Context, IERC20, IERC20Metadata {
    mapping(address => uint256) private _balances;

    mapping(address => mapping(address => uint256)) private _allowances;

    uint256 private _totalSupply;

    string private _name;
    string private _symbol;

    /**
     * @dev Sets the values for {name} and {symbol}.
     *
     * The default value of {decimals} is 18. To select a different value for
     * {decimals} you should overload it.
     *
     * All two of these values are immutable: they can only be set once during
     * construction.
     */
    constructor(string memory name_, string memory symbol_) {
        _name = name_;
        _symbol = symbol_;
    }

    /**
     * @dev Returns the name of the token.
     */
    function name() public view virtual override returns (string memory) {
        return _name;
    }

    /**
     * @dev Returns the symbol of the token, usually a shorter version of the
     * name.
     */
    function symbol() public view virtual override returns (string memory) {
        return _symbol;
    }

    /**
     * @dev Returns the number of decimals used to get its user representation.
     * For example, if `decimals` equals `2`, a balance of `505` tokens should
     * be displayed to a user as `5.05` (`505 / 10 ** 2`).
     *
     * Tokens usually opt for a value of 18, imitating the relationship between
     * Ether and Wei. This is the value {ERC20} uses, unless this function is
     * overridden;
     *
     * NOTE: This information is only used for _display_ purposes: it in
     * no way affects any of the arithmetic of the contract, including
     * {IERC20-balanceOf} and {IERC20-transfer}.
     */
    function decimals() public view virtual override returns (uint8) {
        return 18;
    }

    /**
     * @dev See {IERC20-totalSupply}.
     */
    function totalSupply() public view virtual override returns (uint256) {
        return _totalSupply;
    }

    /**
     * @dev See {IERC20-balanceOf}.
     */
    function balanceOf(address account) public view virtual override returns (uint256) {
        return _balances[account];
    }

    /**
     * @dev See {IERC20-transfer}.
     *
     * Requirements:
     *
     * - `to` cannot be the zero address.
     * - the caller must have a balance of at least `amount`.
     */
    function transfer(address to, uint256 amount) public virtual override returns (bool) {
        address owner = _msgSender();
        _transfer(owner, to, amount);
        return true;
    }

    /**
     * @dev See {IERC20-allowance}.
     */
    function allowance(address owner, address spender) public view virtual override returns (uint256) {
        return _allowances[owner][spender];
    }

    /**
     * @dev See {IERC20-approve}.
     *
     * NOTE: If `amount` is the maximum `uint256`, the allowance is not updated on
     * `transferFrom`. This is semantically equivalent to an infinite approval.
     *
     * Requirements:
     *
     * - `spender` cannot be the zero address.
     */
    function approve(address spender, uint256 amount) public virtual override returns (bool) {
        address owner = _msgSender();
        _approve(owner, spender, amount);
        return true;
    }

    /**
     * @dev See {IERC20-transferFrom}.
     *
     * Emits an {Approval} event indicating the updated allowance. This is not
     * required by the EIP. See the note at the beginning of {ERC20}.
     *
     * NOTE: Does not update the allowance if the current allowance
     * is the maximum `uint256`.
     *
     * Requirements:
     *
     * - `from` and `to` cannot be the zero address.
     * - `from` must have a balance of at least `amount`.
     * - the caller must have allowance for ``from``'s tokens of at least
     * `amount`.
     */
    function transferFrom(address from, address to, uint256 amount) public virtual override returns (bool) {
        address spender = _msgSender();
        _spendAllowance(from, spender, amount);
        _transfer(from, to, amount);
        return true;
    }

    /**
     * @dev Atomically increases the allowance granted to `spender` by the caller.
     *
     * This is an alternative to {approve} that can be used as a mitigation for
     * problems described in {IERC20-approve}.
     *
     * Emits an {Approval} event indicating the updated allowance.
     *
     * Requirements:
     *
     * - `spender` cannot be the zero address.
     */
    function increaseAllowance(address spender, uint256 addedValue) public virtual returns (bool) {
        address owner = _msgSender();
        _approve(owner, spender, allowance(owner, spender) + addedValue);
        return true;
    }

    /**
     * @dev Atomically decreases the allowance granted to `spender` by the caller.
     *
     * This is an alternative to {approve} that can be used as a mitigation for
     * problems described in {IERC20-approve}.
     *
     * Emits an {Approval} event indicating the updated allowance.
     *
     * Requirements:
     *
     * - `spender` cannot be the zero address.
     * - `spender` must have allowance for the caller of at least
     * `subtractedValue`.
     */
    function decreaseAllowance(address spender, uint256 subtractedValue) public virtual returns (bool) {
        address owner = _msgSender();
        uint256 currentAllowance = allowance(owner, spender);
        require(currentAllowance >= subtractedValue, "ERC20: decreased allowance below zero");
        unchecked {
            _approve(owner, spender, currentAllowance - subtractedValue);
        }

        return true;
    }

    /**
     * @dev Moves `amount` of tokens from `from` to `to`.
     *
     * This internal function is equivalent to {transfer}, and can be used to
     * e.g. implement automatic token fees, slashing mechanisms, etc.
     *
     * Emits a {Transfer} event.
     *
     * Requirements:
     *
     * - `from` cannot be the zero address.
     * - `to` cannot be the zero address.
     * - `from` must have a balance of at least `amount`.
     */
    function _transfer(address from, address to, uint256 amount) internal virtual {
        require(from != address(0), "ERC20: transfer from the zero address");
        require(to != address(0), "ERC20: transfer to the zero address");

        _beforeTokenTransfer(from, to, amount);

        uint256 fromBalance = _balances[from];
        require(fromBalance >= amount, "ERC20: transfer amount exceeds balance");
        unchecked {
            _balances[from] = fromBalance - amount;
            // Overflow not possible: the sum of all balances is capped by totalSupply, and the sum is preserved by
            // decrementing then incrementing.
            _balances[to] += amount;
        }

        emit Transfer(from, to, amount);

        _afterTokenTransfer(from, to, amount);
    }

    /** @dev Creates `amount` tokens and assigns them to `account`, increasing
     * the total supply.
     *
     * Emits a {Transfer} event with `from` set to the zero address.
     *
     * Requirements:
     *
     * - `account` cannot be the zero address.
     */
    function _mint(address account, uint256 amount) internal virtual {
        require(account != address(0), "ERC20: mint to the zero address");

        _beforeTokenTransfer(address(0), account, amount);

        _totalSupply += amount;
        unchecked {
            // Overflow not possible: balance + amount is at most totalSupply + amount, which is checked above.
            _balances[account] += amount;
        }
        emit Transfer(address(0), account, amount);

        _afterTokenTransfer(address(0), account, amount);
    }

    /**
     * @dev Destroys `amount` tokens from `account`, reducing the
     * total supply.
     *
     * Emits a {Transfer} event with `to` set to the zero address.
     *
     * Requirements:
     *
     * - `account` cannot be the zero address.
     * - `account` must have at least `amount` tokens.
     */
    function _burn(address account, uint256 amount) internal virtual {
        require(account != address(0), "ERC20: burn from the zero address");

        _beforeTokenTransfer(account, address(0), amount);

        uint256 accountBalance = _balances[account];
        require(accountBalance >= amount, "ERC20: burn amount exceeds balance");
        unchecked {
            _balances[account] = accountBalance - amount;
            // Overflow not possible: amount <= accountBalance <= totalSupply.
            _totalSupply -= amount;
        }

        emit Transfer(account, address(0), amount);

        _afterTokenTransfer(account, address(0), amount);
    }

    /**
     * @dev Sets `amount` as the allowance of `spender` over the `owner` s tokens.
     *
     * This internal function is equivalent to `approve`, and can be used to
     * e.g. set automatic allowances for certain subsystems, etc.
     *
     * Emits an {Approval} event.
     *
     * Requirements:
     *
     * - `owner` cannot be the zero address.
     * - `spender` cannot be the zero address.
     */
    function _approve(address owner, address spender, uint256 amount) internal virtual {
        require(owner != address(0), "ERC20: approve from the zero address");
        require(spender != address(0), "ERC20: approve to the zero address");

        _allowances[owner][spender] = amount;
        emit Approval(owner, spender, amount);
    }

    /**
     * @dev Updates `owner` s allowance for `spender` based on spent `amount`.
     *
     * Does not update the allowance amount in case of infinite allowance.
     * Revert if not enough allowance is available.
     *
     * Might emit an {Approval} event.
     */
    function _spendAllowance(address owner, address spender, uint256 amount) internal virtual {
        uint256 currentAllowance = allowance(owner, spender);
        if (currentAllowance != type(uint256).max) {
            require(currentAllowance >= amount, "ERC20: insufficient allowance");
            unchecked {
                _approve(owner, spender, currentAllowance - amount);
            }
        }
    }

    /**
     * @dev Hook that is called before any transfer of tokens. This includes
     * minting and burning.
     *
     * Calling conditions:
     *
     * - when `from` and `to` are both non-zero, `amount` of ``from``'s tokens
     * will be transferred to `to`.
     * - when `from` is zero, `amount` tokens will be minted for `to`.
     * - when `to` is zero, `amount` of ``from``'s tokens will be burned.
     * - `from` and `to` are never both zero.
     *
     * To learn more about hooks, head to xref:ROOT:extending-contracts.adoc#using-hooks[Using Hooks].
     */
    function _beforeTokenTransfer(address from, address to, uint256 amount) internal virtual {}

    /**
     * @dev Hook that is called after any transfer of tokens. This includes
     * minting and burning.
     *
     * Calling conditions:
     *
     * - when `from` and `to` are both non-zero, `amount` of ``from``'s tokens
     * has been transferred to `to`.
     * - when `from` is zero, `amount` tokens have been minted for `to`.
     * - when `to` is zero, `amount` of ``from``'s tokens have been burned.
     * - `from` and `to` are never both zero.
     *
     * To learn more about hooks, head to xref:ROOT:extending-contracts.adoc#using-hooks[Using Hooks].
     */
    function _afterTokenTransfer(address from, address to, uint256 amount) internal virtual {}
}

// OpenZeppelin Contracts v4.4.1 (token/ERC20/extensions/draft-IERC20Permit.sol)

pragma solidity ^0.8.0;

/**
 * @dev Interface of the ERC20 Permit extension allowing approvals to be made via signatures, as defined in
 * https://eips.ethereum.org/EIPS/eip-2612[EIP-2612].
 *
 * Adds the {permit} method, which can be used to change an account's ERC20 allowance (see {IERC20-allowance}) by
 * presenting a message signed by the account. By not relying on {IERC20-approve}, the token holder account doesn't
 * need to send a transaction, and thus is not required to hold Ether at all.
 */
interface IERC20Permit {
    /**
     * @dev Sets `value` as the allowance of `spender` over ``owner``'s tokens,
     * given ``owner``'s signed approval.
     *
     * IMPORTANT: The same issues {IERC20-approve} has related to transaction
     * ordering also apply here.
     *
     * Emits an {Approval} event.
     *
     * Requirements:
     *
     * - `spender` cannot be the zero address.
     * - `deadline` must be a timestamp in the future.
     * - `v`, `r` and `s` must be a valid `secp256k1` signature from `owner`
     * over the EIP712-formatted function arguments.
     * - the signature must use ``owner``'s current nonce (see {nonces}).
     *
     * For more information on the signature format, see the
     * https://eips.ethereum.org/EIPS/eip-2612#specification[relevant EIP
     * section].
     */
    function permit(
        address owner,
        address spender,
        uint256 value,
        uint256 deadline,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external;

    /**
     * @dev Returns the current nonce for `owner`. This value must be
     * included whenever a signature is generated for {permit}.
     *
     * Every successful call to {permit} increases ``owner``'s nonce by one. This
     * prevents a signature from being used multiple times.
     */
    function nonces(address owner) external view returns (uint256);

    /**
     * @dev Returns the domain separator used in the encoding of the signature for {permit}, as defined by {EIP712}.
     */
    // solhint-disable-next-line func-name-mixedcase
    function DOMAIN_SEPARATOR() external view returns (bytes32);
}

// OpenZeppelin Contracts (last updated v4.8.0) (utils/math/Math.sol)

pragma solidity ^0.8.0;

/**
 * @dev Standard math utilities missing in the Solidity language.
 */
library Math {
    enum Rounding {
        Down, // Toward negative infinity
        Up, // Toward infinity
        Zero // Toward zero
    }

    /**
     * @dev Returns the largest of two numbers.
     */
    function max(uint256 a, uint256 b) internal pure returns (uint256) {
        return a > b ? a : b;
    }

    /**
     * @dev Returns the smallest of two numbers.
     */
    function min(uint256 a, uint256 b) internal pure returns (uint256) {
        return a < b ? a : b;
    }

    /**
     * @dev Returns the average of two numbers. The result is rounded towards
     * zero.
     */
    function average(uint256 a, uint256 b) internal pure returns (uint256) {
        // (a + b) / 2 can overflow.
        return (a & b) + (a ^ b) / 2;
    }

    /**
     * @dev Returns the ceiling of the division of two numbers.
     *
     * This differs from standard division with `/` in that it rounds up instead
     * of rounding down.
     */
    function ceilDiv(uint256 a, uint256 b) internal pure returns (uint256) {
        // (a + b - 1) / b can overflow on addition, so we distribute.
        return a == 0 ? 0 : (a - 1) / b + 1;
    }

    /**
     * @notice Calculates floor(x * y / denominator) with full precision. Throws if result overflows a uint256 or denominator == 0
     * @dev Original credit to Remco Bloemen under MIT license (https://xn--2-umb.com/21/muldiv)
     * with further edits by Uniswap Labs also under MIT license.
     */
    function mulDiv(uint256 x, uint256 y, uint256 denominator) internal pure returns (uint256 result) {
        unchecked {
            // 512-bit multiply [prod1 prod0] = x * y. Compute the product mod 2^256 and mod 2^256 - 1, then use
            // use the Chinese Remainder Theorem to reconstruct the 512 bit result. The result is stored in two 256
            // variables such that product = prod1 * 2^256 + prod0.
            uint256 prod0; // Least significant 256 bits of the product
            uint256 prod1; // Most significant 256 bits of the product
            assembly {
                let mm := mulmod(x, y, not(0))
                prod0 := mul(x, y)
                prod1 := sub(sub(mm, prod0), lt(mm, prod0))
            }

            // Handle non-overflow cases, 256 by 256 division.
            if (prod1 == 0) {
                return prod0 / denominator;
            }

            // Make sure the result is less than 2^256. Also prevents denominator == 0.
            require(denominator > prod1);

            ///////////////////////////////////////////////
            // 512 by 256 division.
            ///////////////////////////////////////////////

            // Make division exact by subtracting the remainder from [prod1 prod0].
            uint256 remainder;
            assembly {
                // Compute remainder using mulmod.
                remainder := mulmod(x, y, denominator)

                // Subtract 256 bit number from 512 bit number.
                prod1 := sub(prod1, gt(remainder, prod0))
                prod0 := sub(prod0, remainder)
            }

            // Factor powers of two out of denominator and compute largest power of two divisor of denominator. Always >= 1.
            // See https://cs.stackexchange.com/q/138556/92363.

            // Does not overflow because the denominator cannot be zero at this stage in the function.
            uint256 twos = denominator & (~denominator + 1);
            assembly {
                // Divide denominator by twos.
                denominator := div(denominator, twos)

                // Divide [prod1 prod0] by twos.
                prod0 := div(prod0, twos)

                // Flip twos such that it is 2^256 / twos. If twos is zero, then it becomes one.
                twos := add(div(sub(0, twos), twos), 1)
            }

            // Shift in bits from prod1 into prod0.
            prod0 |= prod1 * twos;

            // Invert denominator mod 2^256. Now that denominator is an odd number, it has an inverse modulo 2^256 such
            // that denominator * inv = 1 mod 2^256. Compute the inverse by starting with a seed that is correct for
            // four bits. That is, denominator * inv = 1 mod 2^4.
            uint256 inverse = (3 * denominator) ^ 2;

            // Use the Newton-Raphson iteration to improve the precision. Thanks to Hensel's lifting lemma, this also works
            // in modular arithmetic, doubling the correct bits in each step.
            inverse *= 2 - denominator * inverse; // inverse mod 2^8
            inverse *= 2 - denominator * inverse; // inverse mod 2^16
            inverse *= 2 - denominator * inverse; // inverse mod 2^32
            inverse *= 2 - denominator * inverse; // inverse mod 2^64
            inverse *= 2 - denominator * inverse; // inverse mod 2^128
            inverse *= 2 - denominator * inverse; // inverse mod 2^256

            // Because the division is now exact we can divide by multiplying with the modular inverse of denominator.
            // This will give us the correct result modulo 2^256. Since the preconditions guarantee that the outcome is
            // less than 2^256, this is the final result. We don't need to compute the high bits of the result and prod1
            // is no longer required.
            result = prod0 * inverse;
            return result;
        }
    }

    /**
     * @notice Calculates x * y / denominator with full precision, following the selected rounding direction.
     */
    function mulDiv(uint256 x, uint256 y, uint256 denominator, Rounding rounding) internal pure returns (uint256) {
        uint256 result = mulDiv(x, y, denominator);
        if (rounding == Rounding.Up && mulmod(x, y, denominator) > 0) {
            result += 1;
        }
        return result;
    }

    /**
     * @dev Returns the square root of a number. If the number is not a perfect square, the value is rounded down.
     *
     * Inspired by Henry S. Warren, Jr.'s "Hacker's Delight" (Chapter 11).
     */
    function sqrt(uint256 a) internal pure returns (uint256) {
        if (a == 0) {
            return 0;
        }

        // For our first guess, we get the biggest power of 2 which is smaller than the square root of the target.
        //
        // We know that the "msb" (most significant bit) of our target number `a` is a power of 2 such that we have
        // `msb(a) <= a < 2*msb(a)`. This value can be written `msb(a)=2**k` with `k=log2(a)`.
        //
        // This can be rewritten `2**log2(a) <= a < 2**(log2(a) + 1)`
        // → `sqrt(2**k) <= sqrt(a) < sqrt(2**(k+1))`
        // → `2**(k/2) <= sqrt(a) < 2**((k+1)/2) <= 2**(k/2 + 1)`
        //
        // Consequently, `2**(log2(a) / 2)` is a good first approximation of `sqrt(a)` with at least 1 correct bit.
        uint256 result = 1 << (log2(a) >> 1);

        // At this point `result` is an estimation with one bit of precision. We know the true value is a uint128,
        // since it is the square root of a uint256. Newton's method converges quadratically (precision doubles at
        // every iteration). We thus need at most 7 iteration to turn our partial result with one bit of precision
        // into the expected uint128 result.
        unchecked {
            result = (result + a / result) >> 1;
            result = (result + a / result) >> 1;
            result = (result + a / result) >> 1;
            result = (result + a / result) >> 1;
            result = (result + a / result) >> 1;
            result = (result + a / result) >> 1;
            result = (result + a / result) >> 1;
            return min(result, a / result);
        }
    }

    /**
     * @notice Calculates sqrt(a), following the selected rounding direction.
     */
    function sqrt(uint256 a, Rounding rounding) internal pure returns (uint256) {
        unchecked {
            uint256 result = sqrt(a);
            return result + (rounding == Rounding.Up && result * result < a ? 1 : 0);
        }
    }

    /**
     * @dev Return the log in base 2, rounded down, of a positive value.
     * Returns 0 if given 0.
     */
    function log2(uint256 value) internal pure returns (uint256) {
        uint256 result = 0;
        unchecked {
            if (value >> 128 > 0) {
                value >>= 128;
                result += 128;
            }
            if (value >> 64 > 0) {
                value >>= 64;
                result += 64;
            }
            if (value >> 32 > 0) {
                value >>= 32;
                result += 32;
            }
            if (value >> 16 > 0) {
                value >>= 16;
                result += 16;
            }
            if (value >> 8 > 0) {
                value >>= 8;
                result += 8;
            }
            if (value >> 4 > 0) {
                value >>= 4;
                result += 4;
            }
            if (value >> 2 > 0) {
                value >>= 2;
                result += 2;
            }
            if (value >> 1 > 0) {
                result += 1;
            }
        }
        return result;
    }

    /**
     * @dev Return the log in base 2, following the selected rounding direction, of a positive value.
     * Returns 0 if given 0.
     */
    function log2(uint256 value, Rounding rounding) internal pure returns (uint256) {
        unchecked {
            uint256 result = log2(value);
            return result + (rounding == Rounding.Up && 1 << result < value ? 1 : 0);
        }
    }

    /**
     * @dev Return the log in base 10, rounded down, of a positive value.
     * Returns 0 if given 0.
     */
    function log10(uint256 value) internal pure returns (uint256) {
        uint256 result = 0;
        unchecked {
            if (value >= 10 ** 64) {
                value /= 10 ** 64;
                result += 64;
            }
            if (value >= 10 ** 32) {
                value /= 10 ** 32;
                result += 32;
            }
            if (value >= 10 ** 16) {
                value /= 10 ** 16;
                result += 16;
            }
            if (value >= 10 ** 8) {
                value /= 10 ** 8;
                result += 8;
            }
            if (value >= 10 ** 4) {
                value /= 10 ** 4;
                result += 4;
            }
            if (value >= 10 ** 2) {
                value /= 10 ** 2;
                result += 2;
            }
            if (value >= 10 ** 1) {
                result += 1;
            }
        }
        return result;
    }

    /**
     * @dev Return the log in base 10, following the selected rounding direction, of a positive value.
     * Returns 0 if given 0.
     */
    function log10(uint256 value, Rounding rounding) internal pure returns (uint256) {
        unchecked {
            uint256 result = log10(value);
            return result + (rounding == Rounding.Up && 10 ** result < value ? 1 : 0);
        }
    }

    /**
     * @dev Return the log in base 256, rounded down, of a positive value.
     * Returns 0 if given 0.
     *
     * Adding one to the result gives the number of pairs of hex symbols needed to represent `value` as a hex string.
     */
    function log256(uint256 value) internal pure returns (uint256) {
        uint256 result = 0;
        unchecked {
            if (value >> 128 > 0) {
                value >>= 128;
                result += 16;
            }
            if (value >> 64 > 0) {
                value >>= 64;
                result += 8;
            }
            if (value >> 32 > 0) {
                value >>= 32;
                result += 4;
            }
            if (value >> 16 > 0) {
                value >>= 16;
                result += 2;
            }
            if (value >> 8 > 0) {
                result += 1;
            }
        }
        return result;
    }

    /**
     * @dev Return the log in base 10, following the selected rounding direction, of a positive value.
     * Returns 0 if given 0.
     */
    function log256(uint256 value, Rounding rounding) internal pure returns (uint256) {
        unchecked {
            uint256 result = log256(value);
            return result + (rounding == Rounding.Up && 1 << (result * 8) < value ? 1 : 0);
        }
    }
}

// OpenZeppelin Contracts (last updated v4.8.0) (utils/Strings.sol)

pragma solidity ^0.8.0;

/**
 * @dev String operations.
 */
library Strings {
    bytes16 private constant _SYMBOLS = "0123456789abcdef";
    uint8 private constant _ADDRESS_LENGTH = 20;

    /**
     * @dev Converts a `uint256` to its ASCII `string` decimal representation.
     */
    function toString(uint256 value) internal pure returns (string memory) {
        unchecked {
            uint256 length = Math.log10(value) + 1;
            string memory buffer = new string(length);
            uint256 ptr;
            /// @solidity memory-safe-assembly
            assembly {
                ptr := add(buffer, add(32, length))
            }
            while (true) {
                ptr--;
                /// @solidity memory-safe-assembly
                assembly {
                    mstore8(ptr, byte(mod(value, 10), _SYMBOLS))
                }
                value /= 10;
                if (value == 0) break;
            }
            return buffer;
        }
    }

    /**
     * @dev Converts a `uint256` to its ASCII `string` hexadecimal representation.
     */
    function toHexString(uint256 value) internal pure returns (string memory) {
        unchecked {
            return toHexString(value, Math.log256(value) + 1);
        }
    }

    /**
     * @dev Converts a `uint256` to its ASCII `string` hexadecimal representation with fixed length.
     */
    function toHexString(uint256 value, uint256 length) internal pure returns (string memory) {
        bytes memory buffer = new bytes(2 * length + 2);
        buffer[0] = "0";
        buffer[1] = "x";
        for (uint256 i = 2 * length + 1; i > 1; --i) {
            buffer[i] = _SYMBOLS[value & 0xf];
            value >>= 4;
        }
        require(value == 0, "Strings: hex length insufficient");
        return string(buffer);
    }

    /**
     * @dev Converts an `address` with fixed length of 20 bytes to its not checksummed ASCII `string` hexadecimal representation.
     */
    function toHexString(address addr) internal pure returns (string memory) {
        return toHexString(uint256(uint160(addr)), _ADDRESS_LENGTH);
    }
}

// OpenZeppelin Contracts (last updated v4.8.0) (utils/cryptography/ECDSA.sol)

pragma solidity ^0.8.0;

/**
 * @dev Elliptic Curve Digital Signature Algorithm (ECDSA) operations.
 *
 * These functions can be used to verify that a message was signed by the holder
 * of the private keys of a given address.
 */
library ECDSA {
    enum RecoverError {
        NoError,
        InvalidSignature,
        InvalidSignatureLength,
        InvalidSignatureS,
        InvalidSignatureV // Deprecated in v4.8
    }

    function _throwError(RecoverError error) private pure {
        if (error == RecoverError.NoError) {
            return; // no error: do nothing
        } else if (error == RecoverError.InvalidSignature) {
            revert("ECDSA: invalid signature");
        } else if (error == RecoverError.InvalidSignatureLength) {
            revert("ECDSA: invalid signature length");
        } else if (error == RecoverError.InvalidSignatureS) {
            revert("ECDSA: invalid signature 's' value");
        }
    }

    /**
     * @dev Returns the address that signed a hashed message (`hash`) with
     * `signature` or error string. This address can then be used for verification purposes.
     *
     * The `ecrecover` EVM opcode allows for malleable (non-unique) signatures:
     * this function rejects them by requiring the `s` value to be in the lower
     * half order, and the `v` value to be either 27 or 28.
     *
     * IMPORTANT: `hash` _must_ be the result of a hash operation for the
     * verification to be secure: it is possible to craft signatures that
     * recover to arbitrary addresses for non-hashed data. A safe way to ensure
     * this is by receiving a hash of the original message (which may otherwise
     * be too long), and then calling {toEthSignedMessageHash} on it.
     *
     * Documentation for signature generation:
     * - with https://web3js.readthedocs.io/en/v1.3.4/web3-eth-accounts.html#sign[Web3.js]
     * - with https://docs.ethers.io/v5/api/signer/#Signer-signMessage[ethers]
     *
     * _Available since v4.3._
     */
    function tryRecover(bytes32 hash, bytes memory signature) internal pure returns (address, RecoverError) {
        if (signature.length == 65) {
            bytes32 r;
            bytes32 s;
            uint8 v;
            // ecrecover takes the signature parameters, and the only way to get them
            // currently is to use assembly.
            /// @solidity memory-safe-assembly
            assembly {
                r := mload(add(signature, 0x20))
                s := mload(add(signature, 0x40))
                v := byte(0, mload(add(signature, 0x60)))
            }
            return tryRecover(hash, v, r, s);
        } else {
            return (address(0), RecoverError.InvalidSignatureLength);
        }
    }

    /**
     * @dev Returns the address that signed a hashed message (`hash`) with
     * `signature`. This address can then be used for verification purposes.
     *
     * The `ecrecover` EVM opcode allows for malleable (non-unique) signatures:
     * this function rejects them by requiring the `s` value to be in the lower
     * half order, and the `v` value to be either 27 or 28.
     *
     * IMPORTANT: `hash` _must_ be the result of a hash operation for the
     * verification to be secure: it is possible to craft signatures that
     * recover to arbitrary addresses for non-hashed data. A safe way to ensure
     * this is by receiving a hash of the original message (which may otherwise
     * be too long), and then calling {toEthSignedMessageHash} on it.
     */
    function recover(bytes32 hash, bytes memory signature) internal pure returns (address) {
        (address recovered, RecoverError error) = tryRecover(hash, signature);
        _throwError(error);
        return recovered;
    }

    /**
     * @dev Overload of {ECDSA-tryRecover} that receives the `r` and `vs` short-signature fields separately.
     *
     * See https://eips.ethereum.org/EIPS/eip-2098[EIP-2098 short signatures]
     *
     * _Available since v4.3._
     */
    function tryRecover(bytes32 hash, bytes32 r, bytes32 vs) internal pure returns (address, RecoverError) {
        bytes32 s = vs & bytes32(0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff);
        uint8 v = uint8((uint256(vs) >> 255) + 27);
        return tryRecover(hash, v, r, s);
    }

    /**
     * @dev Overload of {ECDSA-recover} that receives the `r and `vs` short-signature fields separately.
     *
     * _Available since v4.2._
     */
    function recover(bytes32 hash, bytes32 r, bytes32 vs) internal pure returns (address) {
        (address recovered, RecoverError error) = tryRecover(hash, r, vs);
        _throwError(error);
        return recovered;
    }

    /**
     * @dev Overload of {ECDSA-tryRecover} that receives the `v`,
     * `r` and `s` signature fields separately.
     *
     * _Available since v4.3._
     */
    function tryRecover(bytes32 hash, uint8 v, bytes32 r, bytes32 s) internal pure returns (address, RecoverError) {
        // EIP-2 still allows signature malleability for ecrecover(). Remove this possibility and make the signature
        // unique. Appendix F in the Ethereum Yellow paper (https://ethereum.github.io/yellowpaper/paper.pdf), defines
        // the valid range for s in (301): 0 < s < secp256k1n ÷ 2 + 1, and for v in (302): v ∈ {27, 28}. Most
        // signatures from current libraries generate a unique signature with an s-value in the lower half order.
        //
        // If your library generates malleable signatures, such as s-values in the upper range, calculate a new s-value
        // with 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141 - s1 and flip v from 27 to 28 or
        // vice versa. If your library also generates signatures with 0/1 for v instead 27/28, add 27 to v to accept
        // these malleable signatures as well.
        if (uint256(s) > 0x7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF5D576E7357A4501DDFE92F46681B20A0) {
            return (address(0), RecoverError.InvalidSignatureS);
        }

        // If the signature is valid (and not malleable), return the signer address
        address signer = ecrecover(hash, v, r, s);
        if (signer == address(0)) {
            return (address(0), RecoverError.InvalidSignature);
        }

        return (signer, RecoverError.NoError);
    }

    /**
     * @dev Overload of {ECDSA-recover} that receives the `v`,
     * `r` and `s` signature fields separately.
     */
    function recover(bytes32 hash, uint8 v, bytes32 r, bytes32 s) internal pure returns (address) {
        (address recovered, RecoverError error) = tryRecover(hash, v, r, s);
        _throwError(error);
        return recovered;
    }

    /**
     * @dev Returns an Ethereum Signed Message, created from a `hash`. This
     * produces hash corresponding to the one signed with the
     * https://eth.wiki/json-rpc/API#eth_sign[`eth_sign`]
     * JSON-RPC method as part of EIP-191.
     *
     * See {recover}.
     */
    function toEthSignedMessageHash(bytes32 hash) internal pure returns (bytes32) {
        // 32 is the length in bytes of hash,
        // enforced by the type signature above
        return keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n32", hash));
    }

    /**
     * @dev Returns an Ethereum Signed Message, created from `s`. This
     * produces hash corresponding to the one signed with the
     * https://eth.wiki/json-rpc/API#eth_sign[`eth_sign`]
     * JSON-RPC method as part of EIP-191.
     *
     * See {recover}.
     */
    function toEthSignedMessageHash(bytes memory s) internal pure returns (bytes32) {
        return keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n", Strings.toString(s.length), s));
    }

    /**
     * @dev Returns an Ethereum Signed Typed Data, created from a
     * `domainSeparator` and a `structHash`. This produces hash corresponding
     * to the one signed with the
     * https://eips.ethereum.org/EIPS/eip-712[`eth_signTypedData`]
     * JSON-RPC method as part of EIP-712.
     *
     * See {recover}.
     */
    function toTypedDataHash(bytes32 domainSeparator, bytes32 structHash) internal pure returns (bytes32) {
        return keccak256(abi.encodePacked("\x19\x01", domainSeparator, structHash));
    }
}

// OpenZeppelin Contracts (last updated v4.8.0) (utils/cryptography/EIP712.sol)

pragma solidity ^0.8.0;

/**
 * @dev https://eips.ethereum.org/EIPS/eip-712[EIP 712] is a standard for hashing and signing of typed structured data.
 *
 * The encoding specified in the EIP is very generic, and such a generic implementation in Solidity is not feasible,
 * thus this contract does not implement the encoding itself. Protocols need to implement the type-specific encoding
 * they need in their contracts using a combination of `abi.encode` and `keccak256`.
 *
 * This contract implements the EIP 712 domain separator ({_domainSeparatorV4}) that is used as part of the encoding
 * scheme, and the final step of the encoding to obtain the message digest that is then signed via ECDSA
 * ({_hashTypedDataV4}).
 *
 * The implementation of the domain separator was designed to be as efficient as possible while still properly updating
 * the chain id to protect against replay attacks on an eventual fork of the chain.
 *
 * NOTE: This contract implements the version of the encoding known as "v4", as implemented by the JSON RPC method
 * https://docs.metamask.io/guide/signing-data.html[`eth_signTypedDataV4` in MetaMask].
 *
 * _Available since v3.4._
 */
abstract contract EIP712 {
    /* solhint-disable var-name-mixedcase */
    // Cache the domain separator as an immutable value, but also store the chain id that it corresponds to, in order to
    // invalidate the cached domain separator if the chain id changes.
    bytes32 private immutable _CACHED_DOMAIN_SEPARATOR;
    uint256 private immutable _CACHED_CHAIN_ID;
    address private immutable _CACHED_THIS;

    bytes32 private immutable _HASHED_NAME;
    bytes32 private immutable _HASHED_VERSION;
    bytes32 private immutable _TYPE_HASH;

    /* solhint-enable var-name-mixedcase */

    /**
     * @dev Initializes the domain separator and parameter caches.
     *
     * The meaning of `name` and `version` is specified in
     * https://eips.ethereum.org/EIPS/eip-712#definition-of-domainseparator[EIP 712]:
     *
     * - `name`: the user readable name of the signing domain, i.e. the name of the DApp or the protocol.
     * - `version`: the current major version of the signing domain.
     *
     * NOTE: These parameters cannot be changed except through a xref:learn::upgrading-smart-contracts.adoc[smart
     * contract upgrade].
     */
    constructor(string memory name, string memory version) {
        bytes32 hashedName = keccak256(bytes(name));
        bytes32 hashedVersion = keccak256(bytes(version));
        bytes32 typeHash = keccak256(
            "EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"
        );
        _HASHED_NAME = hashedName;
        _HASHED_VERSION = hashedVersion;
        _CACHED_CHAIN_ID = block.chainid;
        _CACHED_DOMAIN_SEPARATOR = _buildDomainSeparator(typeHash, hashedName, hashedVersion);
        _CACHED_THIS = address(this);
        _TYPE_HASH = typeHash;
    }

    /**
     * @dev Returns the domain separator for the current chain.
     */
    function _domainSeparatorV4() internal view returns (bytes32) {
        if (address(this) == _CACHED_THIS && block.chainid == _CACHED_CHAIN_ID) {
            return _CACHED_DOMAIN_SEPARATOR;
        } else {
            return _buildDomainSeparator(_TYPE_HASH, _HASHED_NAME, _HASHED_VERSION);
        }
    }

    function _buildDomainSeparator(
        bytes32 typeHash,
        bytes32 nameHash,
        bytes32 versionHash
    ) private view returns (bytes32) {
        return keccak256(abi.encode(typeHash, nameHash, versionHash, block.chainid, address(this)));
    }

    /**
     * @dev Given an already https://eips.ethereum.org/EIPS/eip-712#definition-of-hashstruct[hashed struct], this
     * function returns the hash of the fully encoded EIP712 message for this domain.
     *
     * This hash can be used together with {ECDSA-recover} to obtain the signer of a message. For example:
     *
     * ```solidity
     * bytes32 digest = _hashTypedDataV4(keccak256(abi.encode(
     *     keccak256("Mail(address to,string contents)"),
     *     mailTo,
     *     keccak256(bytes(mailContents))
     * )));
     * address signer = ECDSA.recover(digest, signature);
     * ```
     */
    function _hashTypedDataV4(bytes32 structHash) internal view virtual returns (bytes32) {
        return ECDSA.toTypedDataHash(_domainSeparatorV4(), structHash);
    }
}

// OpenZeppelin Contracts v4.4.1 (utils/Counters.sol)

pragma solidity ^0.8.0;

/**
 * @title Counters
 * @author Matt Condon (@shrugs)
 * @dev Provides counters that can only be incremented, decremented or reset. This can be used e.g. to track the number
 * of elements in a mapping, issuing ERC721 ids, or counting request ids.
 *
 * Include with `using Counters for Counters.Counter;`
 */
library Counters {
    struct Counter {
        // This variable should never be directly accessed by users of the library: interactions must be restricted to
        // the library's function. As of Solidity v0.5.2, this cannot be enforced, though there is a proposal to add
        // this feature: see https://github.com/ethereum/solidity/issues/4637
        uint256 _value; // default: 0
    }

    function current(Counter storage counter) internal view returns (uint256) {
        return counter._value;
    }

    function increment(Counter storage counter) internal {
        unchecked {
            counter._value += 1;
        }
    }

    function decrement(Counter storage counter) internal {
        uint256 value = counter._value;
        require(value > 0, "Counter: decrement overflow");
        unchecked {
            counter._value = value - 1;
        }
    }

    function reset(Counter storage counter) internal {
        counter._value = 0;
    }
}

// OpenZeppelin Contracts (last updated v4.8.0) (token/ERC20/extensions/draft-ERC20Permit.sol)

pragma solidity ^0.8.0;

/**
 * @dev Implementation of the ERC20 Permit extension allowing approvals to be made via signatures, as defined in
 * https://eips.ethereum.org/EIPS/eip-2612[EIP-2612].
 *
 * Adds the {permit} method, which can be used to change an account's ERC20 allowance (see {IERC20-allowance}) by
 * presenting a message signed by the account. By not relying on `{IERC20-approve}`, the token holder account doesn't
 * need to send a transaction, and thus is not required to hold Ether at all.
 *
 * _Available since v3.4._
 */
abstract contract ERC20Permit is ERC20, IERC20Permit, EIP712 {
    using Counters for Counters.Counter;

    mapping(address => Counters.Counter) private _nonces;

    // solhint-disable-next-line var-name-mixedcase
    bytes32 private constant _PERMIT_TYPEHASH =
        keccak256("Permit(address owner,address spender,uint256 value,uint256 nonce,uint256 deadline)");
    /**
     * @dev In previous versions `_PERMIT_TYPEHASH` was declared as `immutable`.
     * However, to ensure consistency with the upgradeable transpiler, we will continue
     * to reserve a slot.
     * @custom:oz-renamed-from _PERMIT_TYPEHASH
     */
    // solhint-disable-next-line var-name-mixedcase
    bytes32 private _PERMIT_TYPEHASH_DEPRECATED_SLOT;

    /**
     * @dev Initializes the {EIP712} domain separator using the `name` parameter, and setting `version` to `"1"`.
     *
     * It's a good idea to use the same `name` that is defined as the ERC20 token name.
     */
    constructor(string memory name) EIP712(name, "1") {}

    /**
     * @dev See {IERC20Permit-permit}.
     */
    function permit(
        address owner,
        address spender,
        uint256 value,
        uint256 deadline,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) public virtual override {
        require(block.timestamp <= deadline, "ERC20Permit: expired deadline");

        bytes32 structHash = keccak256(abi.encode(_PERMIT_TYPEHASH, owner, spender, value, _useNonce(owner), deadline));

        bytes32 hash = _hashTypedDataV4(structHash);

        address signer = ECDSA.recover(hash, v, r, s);
        require(signer == owner, "ERC20Permit: invalid signature");

        _approve(owner, spender, value);
    }

    /**
     * @dev See {IERC20Permit-nonces}.
     */
    function nonces(address owner) public view virtual override returns (uint256) {
        return _nonces[owner].current();
    }

    /**
     * @dev See {IERC20Permit-DOMAIN_SEPARATOR}.
     */
    // solhint-disable-next-line func-name-mixedcase
    function DOMAIN_SEPARATOR() external view override returns (bytes32) {
        return _domainSeparatorV4();
    }

    /**
     * @dev "Consume a nonce": return the current value and increment.
     *
     * _Available since v4.1._
     */
    function _useNonce(address owner) internal virtual returns (uint256 current) {
        Counters.Counter storage nonce = _nonces[owner];
        current = nonce.current();
        nonce.increment();
    }
}

pragma solidity =0.8.18;

interface IProxyStakedKLAY {
    error PermissionDenied();
    error InvalidState();

    event PeriodicStakingStats(uint256 totalShares, uint256 totalSupply);

    function stake() external payable;

    function stakeFor(address recipient) external payable;

    function unstake(uint256 amount) external returns (uint256 tokenId);

    function unstakeAll() external returns (uint256 tokenId);

    function cancel(uint256 claimCheckTokenId) external;

    function claim(uint256 claimCheckTokenId) external;

    function sweep() external;
}

pragma solidity =0.8.18;

/**
 * @title FeeCalculator
 * @author Swapscanner
 * @notice This contract implements a fee mechanism for the staking protocol.
 *
 * Emits a {FeeUpdated} event when the fee is updated.
 *
 * @dev Features:
 *
 * - Maximum fee is hard capped at 30% and never ever cannot be overriden.
 */
abstract contract FeeCalculator {
    error ExcessiveFee();
    error UndefinedFeeTo();

    event FeeUpdated(
        address indexed previousFeeTo,
        address indexed newFeeTo,
        uint16 previousFeeNumerator,
        uint16 previousFeeDenominator,
        uint16 newFeeNumerator,
        uint16 newFeeDenominator
    );

    uint16 public constant MAX_FEE_PERCENTAGE = 30;

    address public feeTo;
    uint16 public feeNumerator = 0;
    uint16 public feeDenominator = 1e4;

    constructor(address newFeeTo) {
        if (newFeeTo == address(0)) revert UndefinedFeeTo();
        feeTo = newFeeTo;
    }

    function setFee(address newFeeTo, uint16 newFeeNumerator, uint16 newFeeDenominator) public virtual {
        if ((100 * newFeeNumerator) / newFeeDenominator > MAX_FEE_PERCENTAGE) revert ExcessiveFee();

        if (newFeeNumerator > 0 && newFeeTo == address(0)) {
            revert UndefinedFeeTo();
        }

        emit FeeUpdated(feeTo, newFeeTo, feeNumerator, feeDenominator, newFeeNumerator, newFeeDenominator);

        feeTo = newFeeTo;
        feeNumerator = newFeeNumerator;
        feeDenominator = newFeeDenominator;
    }

    function _calculateFee(uint256 amount) internal view returns (uint256 fee) {
        return Math.mulDiv(amount, feeNumerator, feeDenominator);
    }
}

pragma solidity =0.8.18;

/**
 * @title SharesMath
 * @author Swapscanner
 * @dev This library provides functions to calculate shares and amount.
 */
library SharesMath {
    uint256 public constant PRECISION_MULTIPLIER = 1e27;

    function calculateShares(
        uint256 amount,
        uint256 totalSupply,
        uint256 totalShares
    ) internal pure returns (uint256 shares) {
        return
            totalSupply < 1 || totalShares < 1
                ? amount * PRECISION_MULTIPLIER
                : Math.mulDiv(amount, totalShares, totalSupply);
    }

    function calculateAmount(
        uint256 shares,
        uint256 totalSupply,
        uint256 totalShares
    ) internal pure returns (uint256 amount) {
        return
            totalSupply < 1 || totalShares < 1
                ? shares / PRECISION_MULTIPLIER
                : Math.mulDiv(totalSupply, shares, totalShares);
    }
}

// OpenZeppelin Contracts (last updated v4.5.0) (governance/utils/IVotes.sol)
pragma solidity ^0.8.0;

/**
 * @dev Common interface for {ERC20Votes}, {ERC721Votes}, and other {Votes}-enabled contracts.
 *
 * _Available since v4.5._
 */
interface IVotes {
    /**
     * @dev Emitted when an account changes their delegate.
     */
    event DelegateChanged(address indexed delegator, address indexed fromDelegate, address indexed toDelegate);

    /**
     * @dev Emitted when a token transfer or delegate change results in changes to a delegate's number of votes.
     */
    event DelegateVotesChanged(address indexed delegate, uint256 previousBalance, uint256 newBalance);

    /**
     * @dev Returns the current amount of votes that `account` has.
     */
    function getVotes(address account) external view returns (uint256);

    /**
     * @dev Returns the amount of votes that `account` had at the end of a past block (`blockNumber`).
     */
    function getPastVotes(address account, uint256 blockNumber) external view returns (uint256);

    /**
     * @dev Returns the total supply of votes available at the end of a past block (`blockNumber`).
     *
     * NOTE: This value is the sum of all available votes, which is not necessarily the sum of all delegated votes.
     * Votes that have not been delegated are still part of total supply, even though they would not participate in a
     * vote.
     */
    function getPastTotalSupply(uint256 blockNumber) external view returns (uint256);

    /**
     * @dev Returns the delegate that `account` has chosen.
     */
    function delegates(address account) external view returns (address);

    /**
     * @dev Delegates votes from the sender to `delegatee`.
     */
    function delegate(address delegatee) external;

    /**
     * @dev Delegates votes from signer to `delegatee`.
     */
    function delegateBySig(address delegatee, uint256 nonce, uint256 expiry, uint8 v, bytes32 r, bytes32 s) external;
}

// OpenZeppelin Contracts (last updated v4.8.0) (utils/math/SafeCast.sol)
// This file was procedurally generated from scripts/generate/templates/SafeCast.js.

pragma solidity ^0.8.0;

/**
 * @dev Wrappers over Solidity's uintXX/intXX casting operators with added overflow
 * checks.
 *
 * Downcasting from uint256/int256 in Solidity does not revert on overflow. This can
 * easily result in undesired exploitation or bugs, since developers usually
 * assume that overflows raise errors. `SafeCast` restores this intuition by
 * reverting the transaction when such an operation overflows.
 *
 * Using this library instead of the unchecked operations eliminates an entire
 * class of bugs, so it's recommended to use it always.
 *
 * Can be combined with {SafeMath} and {SignedSafeMath} to extend it to smaller types, by performing
 * all math on `uint256` and `int256` and then downcasting.
 */
library SafeCast {
    /**
     * @dev Returns the downcasted uint248 from uint256, reverting on
     * overflow (when the input is greater than largest uint248).
     *
     * Counterpart to Solidity's `uint248` operator.
     *
     * Requirements:
     *
     * - input must fit into 248 bits
     *
     * _Available since v4.7._
     */
    function toUint248(uint256 value) internal pure returns (uint248) {
        require(value <= type(uint248).max, "SafeCast: value doesn't fit in 248 bits");
        return uint248(value);
    }

    /**
     * @dev Returns the downcasted uint240 from uint256, reverting on
     * overflow (when the input is greater than largest uint240).
     *
     * Counterpart to Solidity's `uint240` operator.
     *
     * Requirements:
     *
     * - input must fit into 240 bits
     *
     * _Available since v4.7._
     */
    function toUint240(uint256 value) internal pure returns (uint240) {
        require(value <= type(uint240).max, "SafeCast: value doesn't fit in 240 bits");
        return uint240(value);
    }

    /**
     * @dev Returns the downcasted uint232 from uint256, reverting on
     * overflow (when the input is greater than largest uint232).
     *
     * Counterpart to Solidity's `uint232` operator.
     *
     * Requirements:
     *
     * - input must fit into 232 bits
     *
     * _Available since v4.7._
     */
    function toUint232(uint256 value) internal pure returns (uint232) {
        require(value <= type(uint232).max, "SafeCast: value doesn't fit in 232 bits");
        return uint232(value);
    }

    /**
     * @dev Returns the downcasted uint224 from uint256, reverting on
     * overflow (when the input is greater than largest uint224).
     *
     * Counterpart to Solidity's `uint224` operator.
     *
     * Requirements:
     *
     * - input must fit into 224 bits
     *
     * _Available since v4.2._
     */
    function toUint224(uint256 value) internal pure returns (uint224) {
        require(value <= type(uint224).max, "SafeCast: value doesn't fit in 224 bits");
        return uint224(value);
    }

    /**
     * @dev Returns the downcasted uint216 from uint256, reverting on
     * overflow (when the input is greater than largest uint216).
     *
     * Counterpart to Solidity's `uint216` operator.
     *
     * Requirements:
     *
     * - input must fit into 216 bits
     *
     * _Available since v4.7._
     */
    function toUint216(uint256 value) internal pure returns (uint216) {
        require(value <= type(uint216).max, "SafeCast: value doesn't fit in 216 bits");
        return uint216(value);
    }

    /**
     * @dev Returns the downcasted uint208 from uint256, reverting on
     * overflow (when the input is greater than largest uint208).
     *
     * Counterpart to Solidity's `uint208` operator.
     *
     * Requirements:
     *
     * - input must fit into 208 bits
     *
     * _Available since v4.7._
     */
    function toUint208(uint256 value) internal pure returns (uint208) {
        require(value <= type(uint208).max, "SafeCast: value doesn't fit in 208 bits");
        return uint208(value);
    }

    /**
     * @dev Returns the downcasted uint200 from uint256, reverting on
     * overflow (when the input is greater than largest uint200).
     *
     * Counterpart to Solidity's `uint200` operator.
     *
     * Requirements:
     *
     * - input must fit into 200 bits
     *
     * _Available since v4.7._
     */
    function toUint200(uint256 value) internal pure returns (uint200) {
        require(value <= type(uint200).max, "SafeCast: value doesn't fit in 200 bits");
        return uint200(value);
    }

    /**
     * @dev Returns the downcasted uint192 from uint256, reverting on
     * overflow (when the input is greater than largest uint192).
     *
     * Counterpart to Solidity's `uint192` operator.
     *
     * Requirements:
     *
     * - input must fit into 192 bits
     *
     * _Available since v4.7._
     */
    function toUint192(uint256 value) internal pure returns (uint192) {
        require(value <= type(uint192).max, "SafeCast: value doesn't fit in 192 bits");
        return uint192(value);
    }

    /**
     * @dev Returns the downcasted uint184 from uint256, reverting on
     * overflow (when the input is greater than largest uint184).
     *
     * Counterpart to Solidity's `uint184` operator.
     *
     * Requirements:
     *
     * - input must fit into 184 bits
     *
     * _Available since v4.7._
     */
    function toUint184(uint256 value) internal pure returns (uint184) {
        require(value <= type(uint184).max, "SafeCast: value doesn't fit in 184 bits");
        return uint184(value);
    }

    /**
     * @dev Returns the downcasted uint176 from uint256, reverting on
     * overflow (when the input is greater than largest uint176).
     *
     * Counterpart to Solidity's `uint176` operator.
     *
     * Requirements:
     *
     * - input must fit into 176 bits
     *
     * _Available since v4.7._
     */
    function toUint176(uint256 value) internal pure returns (uint176) {
        require(value <= type(uint176).max, "SafeCast: value doesn't fit in 176 bits");
        return uint176(value);
    }

    /**
     * @dev Returns the downcasted uint168 from uint256, reverting on
     * overflow (when the input is greater than largest uint168).
     *
     * Counterpart to Solidity's `uint168` operator.
     *
     * Requirements:
     *
     * - input must fit into 168 bits
     *
     * _Available since v4.7._
     */
    function toUint168(uint256 value) internal pure returns (uint168) {
        require(value <= type(uint168).max, "SafeCast: value doesn't fit in 168 bits");
        return uint168(value);
    }

    /**
     * @dev Returns the downcasted uint160 from uint256, reverting on
     * overflow (when the input is greater than largest uint160).
     *
     * Counterpart to Solidity's `uint160` operator.
     *
     * Requirements:
     *
     * - input must fit into 160 bits
     *
     * _Available since v4.7._
     */
    function toUint160(uint256 value) internal pure returns (uint160) {
        require(value <= type(uint160).max, "SafeCast: value doesn't fit in 160 bits");
        return uint160(value);
    }

    /**
     * @dev Returns the downcasted uint152 from uint256, reverting on
     * overflow (when the input is greater than largest uint152).
     *
     * Counterpart to Solidity's `uint152` operator.
     *
     * Requirements:
     *
     * - input must fit into 152 bits
     *
     * _Available since v4.7._
     */
    function toUint152(uint256 value) internal pure returns (uint152) {
        require(value <= type(uint152).max, "SafeCast: value doesn't fit in 152 bits");
        return uint152(value);
    }

    /**
     * @dev Returns the downcasted uint144 from uint256, reverting on
     * overflow (when the input is greater than largest uint144).
     *
     * Counterpart to Solidity's `uint144` operator.
     *
     * Requirements:
     *
     * - input must fit into 144 bits
     *
     * _Available since v4.7._
     */
    function toUint144(uint256 value) internal pure returns (uint144) {
        require(value <= type(uint144).max, "SafeCast: value doesn't fit in 144 bits");
        return uint144(value);
    }

    /**
     * @dev Returns the downcasted uint136 from uint256, reverting on
     * overflow (when the input is greater than largest uint136).
     *
     * Counterpart to Solidity's `uint136` operator.
     *
     * Requirements:
     *
     * - input must fit into 136 bits
     *
     * _Available since v4.7._
     */
    function toUint136(uint256 value) internal pure returns (uint136) {
        require(value <= type(uint136).max, "SafeCast: value doesn't fit in 136 bits");
        return uint136(value);
    }

    /**
     * @dev Returns the downcasted uint128 from uint256, reverting on
     * overflow (when the input is greater than largest uint128).
     *
     * Counterpart to Solidity's `uint128` operator.
     *
     * Requirements:
     *
     * - input must fit into 128 bits
     *
     * _Available since v2.5._
     */
    function toUint128(uint256 value) internal pure returns (uint128) {
        require(value <= type(uint128).max, "SafeCast: value doesn't fit in 128 bits");
        return uint128(value);
    }

    /**
     * @dev Returns the downcasted uint120 from uint256, reverting on
     * overflow (when the input is greater than largest uint120).
     *
     * Counterpart to Solidity's `uint120` operator.
     *
     * Requirements:
     *
     * - input must fit into 120 bits
     *
     * _Available since v4.7._
     */
    function toUint120(uint256 value) internal pure returns (uint120) {
        require(value <= type(uint120).max, "SafeCast: value doesn't fit in 120 bits");
        return uint120(value);
    }

    /**
     * @dev Returns the downcasted uint112 from uint256, reverting on
     * overflow (when the input is greater than largest uint112).
     *
     * Counterpart to Solidity's `uint112` operator.
     *
     * Requirements:
     *
     * - input must fit into 112 bits
     *
     * _Available since v4.7._
     */
    function toUint112(uint256 value) internal pure returns (uint112) {
        require(value <= type(uint112).max, "SafeCast: value doesn't fit in 112 bits");
        return uint112(value);
    }

    /**
     * @dev Returns the downcasted uint104 from uint256, reverting on
     * overflow (when the input is greater than largest uint104).
     *
     * Counterpart to Solidity's `uint104` operator.
     *
     * Requirements:
     *
     * - input must fit into 104 bits
     *
     * _Available since v4.7._
     */
    function toUint104(uint256 value) internal pure returns (uint104) {
        require(value <= type(uint104).max, "SafeCast: value doesn't fit in 104 bits");
        return uint104(value);
    }

    /**
     * @dev Returns the downcasted uint96 from uint256, reverting on
     * overflow (when the input is greater than largest uint96).
     *
     * Counterpart to Solidity's `uint96` operator.
     *
     * Requirements:
     *
     * - input must fit into 96 bits
     *
     * _Available since v4.2._
     */
    function toUint96(uint256 value) internal pure returns (uint96) {
        require(value <= type(uint96).max, "SafeCast: value doesn't fit in 96 bits");
        return uint96(value);
    }

    /**
     * @dev Returns the downcasted uint88 from uint256, reverting on
     * overflow (when the input is greater than largest uint88).
     *
     * Counterpart to Solidity's `uint88` operator.
     *
     * Requirements:
     *
     * - input must fit into 88 bits
     *
     * _Available since v4.7._
     */
    function toUint88(uint256 value) internal pure returns (uint88) {
        require(value <= type(uint88).max, "SafeCast: value doesn't fit in 88 bits");
        return uint88(value);
    }

    /**
     * @dev Returns the downcasted uint80 from uint256, reverting on
     * overflow (when the input is greater than largest uint80).
     *
     * Counterpart to Solidity's `uint80` operator.
     *
     * Requirements:
     *
     * - input must fit into 80 bits
     *
     * _Available since v4.7._
     */
    function toUint80(uint256 value) internal pure returns (uint80) {
        require(value <= type(uint80).max, "SafeCast: value doesn't fit in 80 bits");
        return uint80(value);
    }

    /**
     * @dev Returns the downcasted uint72 from uint256, reverting on
     * overflow (when the input is greater than largest uint72).
     *
     * Counterpart to Solidity's `uint72` operator.
     *
     * Requirements:
     *
     * - input must fit into 72 bits
     *
     * _Available since v4.7._
     */
    function toUint72(uint256 value) internal pure returns (uint72) {
        require(value <= type(uint72).max, "SafeCast: value doesn't fit in 72 bits");
        return uint72(value);
    }

    /**
     * @dev Returns the downcasted uint64 from uint256, reverting on
     * overflow (when the input is greater than largest uint64).
     *
     * Counterpart to Solidity's `uint64` operator.
     *
     * Requirements:
     *
     * - input must fit into 64 bits
     *
     * _Available since v2.5._
     */
    function toUint64(uint256 value) internal pure returns (uint64) {
        require(value <= type(uint64).max, "SafeCast: value doesn't fit in 64 bits");
        return uint64(value);
    }

    /**
     * @dev Returns the downcasted uint56 from uint256, reverting on
     * overflow (when the input is greater than largest uint56).
     *
     * Counterpart to Solidity's `uint56` operator.
     *
     * Requirements:
     *
     * - input must fit into 56 bits
     *
     * _Available since v4.7._
     */
    function toUint56(uint256 value) internal pure returns (uint56) {
        require(value <= type(uint56).max, "SafeCast: value doesn't fit in 56 bits");
        return uint56(value);
    }

    /**
     * @dev Returns the downcasted uint48 from uint256, reverting on
     * overflow (when the input is greater than largest uint48).
     *
     * Counterpart to Solidity's `uint48` operator.
     *
     * Requirements:
     *
     * - input must fit into 48 bits
     *
     * _Available since v4.7._
     */
    function toUint48(uint256 value) internal pure returns (uint48) {
        require(value <= type(uint48).max, "SafeCast: value doesn't fit in 48 bits");
        return uint48(value);
    }

    /**
     * @dev Returns the downcasted uint40 from uint256, reverting on
     * overflow (when the input is greater than largest uint40).
     *
     * Counterpart to Solidity's `uint40` operator.
     *
     * Requirements:
     *
     * - input must fit into 40 bits
     *
     * _Available since v4.7._
     */
    function toUint40(uint256 value) internal pure returns (uint40) {
        require(value <= type(uint40).max, "SafeCast: value doesn't fit in 40 bits");
        return uint40(value);
    }

    /**
     * @dev Returns the downcasted uint32 from uint256, reverting on
     * overflow (when the input is greater than largest uint32).
     *
     * Counterpart to Solidity's `uint32` operator.
     *
     * Requirements:
     *
     * - input must fit into 32 bits
     *
     * _Available since v2.5._
     */
    function toUint32(uint256 value) internal pure returns (uint32) {
        require(value <= type(uint32).max, "SafeCast: value doesn't fit in 32 bits");
        return uint32(value);
    }

    /**
     * @dev Returns the downcasted uint24 from uint256, reverting on
     * overflow (when the input is greater than largest uint24).
     *
     * Counterpart to Solidity's `uint24` operator.
     *
     * Requirements:
     *
     * - input must fit into 24 bits
     *
     * _Available since v4.7._
     */
    function toUint24(uint256 value) internal pure returns (uint24) {
        require(value <= type(uint24).max, "SafeCast: value doesn't fit in 24 bits");
        return uint24(value);
    }

    /**
     * @dev Returns the downcasted uint16 from uint256, reverting on
     * overflow (when the input is greater than largest uint16).
     *
     * Counterpart to Solidity's `uint16` operator.
     *
     * Requirements:
     *
     * - input must fit into 16 bits
     *
     * _Available since v2.5._
     */
    function toUint16(uint256 value) internal pure returns (uint16) {
        require(value <= type(uint16).max, "SafeCast: value doesn't fit in 16 bits");
        return uint16(value);
    }

    /**
     * @dev Returns the downcasted uint8 from uint256, reverting on
     * overflow (when the input is greater than largest uint8).
     *
     * Counterpart to Solidity's `uint8` operator.
     *
     * Requirements:
     *
     * - input must fit into 8 bits
     *
     * _Available since v2.5._
     */
    function toUint8(uint256 value) internal pure returns (uint8) {
        require(value <= type(uint8).max, "SafeCast: value doesn't fit in 8 bits");
        return uint8(value);
    }

    /**
     * @dev Converts a signed int256 into an unsigned uint256.
     *
     * Requirements:
     *
     * - input must be greater than or equal to 0.
     *
     * _Available since v3.0._
     */
    function toUint256(int256 value) internal pure returns (uint256) {
        require(value >= 0, "SafeCast: value must be positive");
        return uint256(value);
    }

    /**
     * @dev Returns the downcasted int248 from int256, reverting on
     * overflow (when the input is less than smallest int248 or
     * greater than largest int248).
     *
     * Counterpart to Solidity's `int248` operator.
     *
     * Requirements:
     *
     * - input must fit into 248 bits
     *
     * _Available since v4.7._
     */
    function toInt248(int256 value) internal pure returns (int248 downcasted) {
        downcasted = int248(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 248 bits");
    }

    /**
     * @dev Returns the downcasted int240 from int256, reverting on
     * overflow (when the input is less than smallest int240 or
     * greater than largest int240).
     *
     * Counterpart to Solidity's `int240` operator.
     *
     * Requirements:
     *
     * - input must fit into 240 bits
     *
     * _Available since v4.7._
     */
    function toInt240(int256 value) internal pure returns (int240 downcasted) {
        downcasted = int240(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 240 bits");
    }

    /**
     * @dev Returns the downcasted int232 from int256, reverting on
     * overflow (when the input is less than smallest int232 or
     * greater than largest int232).
     *
     * Counterpart to Solidity's `int232` operator.
     *
     * Requirements:
     *
     * - input must fit into 232 bits
     *
     * _Available since v4.7._
     */
    function toInt232(int256 value) internal pure returns (int232 downcasted) {
        downcasted = int232(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 232 bits");
    }

    /**
     * @dev Returns the downcasted int224 from int256, reverting on
     * overflow (when the input is less than smallest int224 or
     * greater than largest int224).
     *
     * Counterpart to Solidity's `int224` operator.
     *
     * Requirements:
     *
     * - input must fit into 224 bits
     *
     * _Available since v4.7._
     */
    function toInt224(int256 value) internal pure returns (int224 downcasted) {
        downcasted = int224(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 224 bits");
    }

    /**
     * @dev Returns the downcasted int216 from int256, reverting on
     * overflow (when the input is less than smallest int216 or
     * greater than largest int216).
     *
     * Counterpart to Solidity's `int216` operator.
     *
     * Requirements:
     *
     * - input must fit into 216 bits
     *
     * _Available since v4.7._
     */
    function toInt216(int256 value) internal pure returns (int216 downcasted) {
        downcasted = int216(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 216 bits");
    }

    /**
     * @dev Returns the downcasted int208 from int256, reverting on
     * overflow (when the input is less than smallest int208 or
     * greater than largest int208).
     *
     * Counterpart to Solidity's `int208` operator.
     *
     * Requirements:
     *
     * - input must fit into 208 bits
     *
     * _Available since v4.7._
     */
    function toInt208(int256 value) internal pure returns (int208 downcasted) {
        downcasted = int208(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 208 bits");
    }

    /**
     * @dev Returns the downcasted int200 from int256, reverting on
     * overflow (when the input is less than smallest int200 or
     * greater than largest int200).
     *
     * Counterpart to Solidity's `int200` operator.
     *
     * Requirements:
     *
     * - input must fit into 200 bits
     *
     * _Available since v4.7._
     */
    function toInt200(int256 value) internal pure returns (int200 downcasted) {
        downcasted = int200(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 200 bits");
    }

    /**
     * @dev Returns the downcasted int192 from int256, reverting on
     * overflow (when the input is less than smallest int192 or
     * greater than largest int192).
     *
     * Counterpart to Solidity's `int192` operator.
     *
     * Requirements:
     *
     * - input must fit into 192 bits
     *
     * _Available since v4.7._
     */
    function toInt192(int256 value) internal pure returns (int192 downcasted) {
        downcasted = int192(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 192 bits");
    }

    /**
     * @dev Returns the downcasted int184 from int256, reverting on
     * overflow (when the input is less than smallest int184 or
     * greater than largest int184).
     *
     * Counterpart to Solidity's `int184` operator.
     *
     * Requirements:
     *
     * - input must fit into 184 bits
     *
     * _Available since v4.7._
     */
    function toInt184(int256 value) internal pure returns (int184 downcasted) {
        downcasted = int184(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 184 bits");
    }

    /**
     * @dev Returns the downcasted int176 from int256, reverting on
     * overflow (when the input is less than smallest int176 or
     * greater than largest int176).
     *
     * Counterpart to Solidity's `int176` operator.
     *
     * Requirements:
     *
     * - input must fit into 176 bits
     *
     * _Available since v4.7._
     */
    function toInt176(int256 value) internal pure returns (int176 downcasted) {
        downcasted = int176(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 176 bits");
    }

    /**
     * @dev Returns the downcasted int168 from int256, reverting on
     * overflow (when the input is less than smallest int168 or
     * greater than largest int168).
     *
     * Counterpart to Solidity's `int168` operator.
     *
     * Requirements:
     *
     * - input must fit into 168 bits
     *
     * _Available since v4.7._
     */
    function toInt168(int256 value) internal pure returns (int168 downcasted) {
        downcasted = int168(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 168 bits");
    }

    /**
     * @dev Returns the downcasted int160 from int256, reverting on
     * overflow (when the input is less than smallest int160 or
     * greater than largest int160).
     *
     * Counterpart to Solidity's `int160` operator.
     *
     * Requirements:
     *
     * - input must fit into 160 bits
     *
     * _Available since v4.7._
     */
    function toInt160(int256 value) internal pure returns (int160 downcasted) {
        downcasted = int160(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 160 bits");
    }

    /**
     * @dev Returns the downcasted int152 from int256, reverting on
     * overflow (when the input is less than smallest int152 or
     * greater than largest int152).
     *
     * Counterpart to Solidity's `int152` operator.
     *
     * Requirements:
     *
     * - input must fit into 152 bits
     *
     * _Available since v4.7._
     */
    function toInt152(int256 value) internal pure returns (int152 downcasted) {
        downcasted = int152(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 152 bits");
    }

    /**
     * @dev Returns the downcasted int144 from int256, reverting on
     * overflow (when the input is less than smallest int144 or
     * greater than largest int144).
     *
     * Counterpart to Solidity's `int144` operator.
     *
     * Requirements:
     *
     * - input must fit into 144 bits
     *
     * _Available since v4.7._
     */
    function toInt144(int256 value) internal pure returns (int144 downcasted) {
        downcasted = int144(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 144 bits");
    }

    /**
     * @dev Returns the downcasted int136 from int256, reverting on
     * overflow (when the input is less than smallest int136 or
     * greater than largest int136).
     *
     * Counterpart to Solidity's `int136` operator.
     *
     * Requirements:
     *
     * - input must fit into 136 bits
     *
     * _Available since v4.7._
     */
    function toInt136(int256 value) internal pure returns (int136 downcasted) {
        downcasted = int136(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 136 bits");
    }

    /**
     * @dev Returns the downcasted int128 from int256, reverting on
     * overflow (when the input is less than smallest int128 or
     * greater than largest int128).
     *
     * Counterpart to Solidity's `int128` operator.
     *
     * Requirements:
     *
     * - input must fit into 128 bits
     *
     * _Available since v3.1._
     */
    function toInt128(int256 value) internal pure returns (int128 downcasted) {
        downcasted = int128(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 128 bits");
    }

    /**
     * @dev Returns the downcasted int120 from int256, reverting on
     * overflow (when the input is less than smallest int120 or
     * greater than largest int120).
     *
     * Counterpart to Solidity's `int120` operator.
     *
     * Requirements:
     *
     * - input must fit into 120 bits
     *
     * _Available since v4.7._
     */
    function toInt120(int256 value) internal pure returns (int120 downcasted) {
        downcasted = int120(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 120 bits");
    }

    /**
     * @dev Returns the downcasted int112 from int256, reverting on
     * overflow (when the input is less than smallest int112 or
     * greater than largest int112).
     *
     * Counterpart to Solidity's `int112` operator.
     *
     * Requirements:
     *
     * - input must fit into 112 bits
     *
     * _Available since v4.7._
     */
    function toInt112(int256 value) internal pure returns (int112 downcasted) {
        downcasted = int112(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 112 bits");
    }

    /**
     * @dev Returns the downcasted int104 from int256, reverting on
     * overflow (when the input is less than smallest int104 or
     * greater than largest int104).
     *
     * Counterpart to Solidity's `int104` operator.
     *
     * Requirements:
     *
     * - input must fit into 104 bits
     *
     * _Available since v4.7._
     */
    function toInt104(int256 value) internal pure returns (int104 downcasted) {
        downcasted = int104(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 104 bits");
    }

    /**
     * @dev Returns the downcasted int96 from int256, reverting on
     * overflow (when the input is less than smallest int96 or
     * greater than largest int96).
     *
     * Counterpart to Solidity's `int96` operator.
     *
     * Requirements:
     *
     * - input must fit into 96 bits
     *
     * _Available since v4.7._
     */
    function toInt96(int256 value) internal pure returns (int96 downcasted) {
        downcasted = int96(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 96 bits");
    }

    /**
     * @dev Returns the downcasted int88 from int256, reverting on
     * overflow (when the input is less than smallest int88 or
     * greater than largest int88).
     *
     * Counterpart to Solidity's `int88` operator.
     *
     * Requirements:
     *
     * - input must fit into 88 bits
     *
     * _Available since v4.7._
     */
    function toInt88(int256 value) internal pure returns (int88 downcasted) {
        downcasted = int88(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 88 bits");
    }

    /**
     * @dev Returns the downcasted int80 from int256, reverting on
     * overflow (when the input is less than smallest int80 or
     * greater than largest int80).
     *
     * Counterpart to Solidity's `int80` operator.
     *
     * Requirements:
     *
     * - input must fit into 80 bits
     *
     * _Available since v4.7._
     */
    function toInt80(int256 value) internal pure returns (int80 downcasted) {
        downcasted = int80(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 80 bits");
    }

    /**
     * @dev Returns the downcasted int72 from int256, reverting on
     * overflow (when the input is less than smallest int72 or
     * greater than largest int72).
     *
     * Counterpart to Solidity's `int72` operator.
     *
     * Requirements:
     *
     * - input must fit into 72 bits
     *
     * _Available since v4.7._
     */
    function toInt72(int256 value) internal pure returns (int72 downcasted) {
        downcasted = int72(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 72 bits");
    }

    /**
     * @dev Returns the downcasted int64 from int256, reverting on
     * overflow (when the input is less than smallest int64 or
     * greater than largest int64).
     *
     * Counterpart to Solidity's `int64` operator.
     *
     * Requirements:
     *
     * - input must fit into 64 bits
     *
     * _Available since v3.1._
     */
    function toInt64(int256 value) internal pure returns (int64 downcasted) {
        downcasted = int64(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 64 bits");
    }

    /**
     * @dev Returns the downcasted int56 from int256, reverting on
     * overflow (when the input is less than smallest int56 or
     * greater than largest int56).
     *
     * Counterpart to Solidity's `int56` operator.
     *
     * Requirements:
     *
     * - input must fit into 56 bits
     *
     * _Available since v4.7._
     */
    function toInt56(int256 value) internal pure returns (int56 downcasted) {
        downcasted = int56(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 56 bits");
    }

    /**
     * @dev Returns the downcasted int48 from int256, reverting on
     * overflow (when the input is less than smallest int48 or
     * greater than largest int48).
     *
     * Counterpart to Solidity's `int48` operator.
     *
     * Requirements:
     *
     * - input must fit into 48 bits
     *
     * _Available since v4.7._
     */
    function toInt48(int256 value) internal pure returns (int48 downcasted) {
        downcasted = int48(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 48 bits");
    }

    /**
     * @dev Returns the downcasted int40 from int256, reverting on
     * overflow (when the input is less than smallest int40 or
     * greater than largest int40).
     *
     * Counterpart to Solidity's `int40` operator.
     *
     * Requirements:
     *
     * - input must fit into 40 bits
     *
     * _Available since v4.7._
     */
    function toInt40(int256 value) internal pure returns (int40 downcasted) {
        downcasted = int40(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 40 bits");
    }

    /**
     * @dev Returns the downcasted int32 from int256, reverting on
     * overflow (when the input is less than smallest int32 or
     * greater than largest int32).
     *
     * Counterpart to Solidity's `int32` operator.
     *
     * Requirements:
     *
     * - input must fit into 32 bits
     *
     * _Available since v3.1._
     */
    function toInt32(int256 value) internal pure returns (int32 downcasted) {
        downcasted = int32(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 32 bits");
    }

    /**
     * @dev Returns the downcasted int24 from int256, reverting on
     * overflow (when the input is less than smallest int24 or
     * greater than largest int24).
     *
     * Counterpart to Solidity's `int24` operator.
     *
     * Requirements:
     *
     * - input must fit into 24 bits
     *
     * _Available since v4.7._
     */
    function toInt24(int256 value) internal pure returns (int24 downcasted) {
        downcasted = int24(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 24 bits");
    }

    /**
     * @dev Returns the downcasted int16 from int256, reverting on
     * overflow (when the input is less than smallest int16 or
     * greater than largest int16).
     *
     * Counterpart to Solidity's `int16` operator.
     *
     * Requirements:
     *
     * - input must fit into 16 bits
     *
     * _Available since v3.1._
     */
    function toInt16(int256 value) internal pure returns (int16 downcasted) {
        downcasted = int16(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 16 bits");
    }

    /**
     * @dev Returns the downcasted int8 from int256, reverting on
     * overflow (when the input is less than smallest int8 or
     * greater than largest int8).
     *
     * Counterpart to Solidity's `int8` operator.
     *
     * Requirements:
     *
     * - input must fit into 8 bits
     *
     * _Available since v3.1._
     */
    function toInt8(int256 value) internal pure returns (int8 downcasted) {
        downcasted = int8(value);
        require(downcasted == value, "SafeCast: value doesn't fit in 8 bits");
    }

    /**
     * @dev Converts an unsigned uint256 into a signed int256.
     *
     * Requirements:
     *
     * - input must be less than or equal to maxInt256.
     *
     * _Available since v3.0._
     */
    function toInt256(uint256 value) internal pure returns (int256) {
        // Note: Unsafe cast below is okay because `type(int256).max` is guaranteed to be positive
        require(value <= uint256(type(int256).max), "SafeCast: value doesn't fit in an int256");
        return int256(value);
    }
}

// OpenZeppelin Contracts (last updated v4.8.1) (token/ERC20/extensions/ERC20Votes.sol)

pragma solidity ^0.8.0;

/**
 * @dev Extension of ERC20 to support Compound-like voting and delegation. This version is more generic than Compound's,
 * and supports token supply up to 2^224^ - 1, while COMP is limited to 2^96^ - 1.
 *
 * NOTE: If exact COMP compatibility is required, use the {ERC20VotesComp} variant of this module.
 *
 * This extension keeps a history (checkpoints) of each account's vote power. Vote power can be delegated either
 * by calling the {delegate} function directly, or by providing a signature to be used with {delegateBySig}. Voting
 * power can be queried through the public accessors {getVotes} and {getPastVotes}.
 *
 * By default, token balance does not account for voting power. This makes transfers cheaper. The downside is that it
 * requires users to delegate to themselves in order to activate checkpoints and have their voting power tracked.
 *
 * _Available since v4.2._
 *
 * Swapscanner fork ERC20VotesCustomBalance differences from ERC20Votes:
 * - Added custom balanceOf, totalSupply, mint, burn functions that could be overriden or called
 *   at the appropriate time.
 * - Removed the _mint and _burn functions.
 * - Updated imports to use node_modules.
 * - Changed the contract name to ERC20VotesCustomBalance.
 */
abstract contract ERC20VotesCustomBalance is IVotes, ERC20Permit {
    struct Checkpoint {
        uint32 fromBlock;
        uint224 votes;
    }

    bytes32 private constant _DELEGATION_TYPEHASH =
        keccak256("Delegation(address delegatee,uint256 nonce,uint256 expiry)");

    mapping(address => address) private _delegates;
    mapping(address => Checkpoint[]) private _checkpoints;
    Checkpoint[] private _totalSupplyCheckpoints;

    /**
     * @dev Get the `pos`-th checkpoint for `account`.
     */
    function checkpoints(address account, uint32 pos) public view virtual returns (Checkpoint memory) {
        return _checkpoints[account][pos];
    }

    /**
     * @dev Get number of checkpoints for `account`.
     */
    function numCheckpoints(address account) public view virtual returns (uint32) {
        return SafeCast.toUint32(_checkpoints[account].length);
    }

    /**
     * @dev Get the address `account` is currently delegating to.
     */
    function delegates(address account) public view virtual override returns (address) {
        return _delegates[account];
    }

    /**
     * @dev Gets the current votes balance for `account`
     */
    function getVotes(address account) public view virtual override returns (uint256) {
        uint256 pos = _checkpoints[account].length;
        return pos == 0 ? 0 : _checkpoints[account][pos - 1].votes;
    }

    /**
     * @dev Retrieve the number of votes for `account` at the end of `blockNumber`.
     *
     * Requirements:
     *
     * - `blockNumber` must have been already mined
     */
    function getPastVotes(address account, uint256 blockNumber) public view virtual override returns (uint256) {
        require(blockNumber < block.number, "ERC20Votes: block not yet mined");
        return _checkpointsLookup(_checkpoints[account], blockNumber);
    }

    /**
     * @dev Retrieve the `totalSupply` at the end of `blockNumber`. Note, this value is the sum of all balances.
     * It is but NOT the sum of all the delegated votes!
     *
     * Requirements:
     *
     * - `blockNumber` must have been already mined
     */
    function getPastTotalSupply(uint256 blockNumber) public view virtual override returns (uint256) {
        require(blockNumber < block.number, "ERC20Votes: block not yet mined");
        return _checkpointsLookup(_totalSupplyCheckpoints, blockNumber);
    }

    /**
     * @dev Lookup a value in a list of (sorted) checkpoints.
     */
    function _checkpointsLookup(Checkpoint[] storage ckpts, uint256 blockNumber) private view returns (uint256) {
        // We run a binary search to look for the earliest checkpoint taken after `blockNumber`.
        //
        // Initially we check if the block is recent to narrow the search range.
        // During the loop, the index of the wanted checkpoint remains in the range [low-1, high).
        // With each iteration, either `low` or `high` is moved towards the middle of the range to maintain the invariant.
        // - If the middle checkpoint is after `blockNumber`, we look in [low, mid)
        // - If the middle checkpoint is before or equal to `blockNumber`, we look in [mid+1, high)
        // Once we reach a single value (when low == high), we've found the right checkpoint at the index high-1, if not
        // out of bounds (in which case we're looking too far in the past and the result is 0).
        // Note that if the latest checkpoint available is exactly for `blockNumber`, we end up with an index that is
        // past the end of the array, so we technically don't find a checkpoint after `blockNumber`, but it works out
        // the same.
        uint256 length = ckpts.length;

        uint256 low = 0;
        uint256 high = length;

        if (length > 5) {
            uint256 mid = length - Math.sqrt(length);
            if (_unsafeAccess(ckpts, mid).fromBlock > blockNumber) {
                high = mid;
            } else {
                low = mid + 1;
            }
        }

        while (low < high) {
            uint256 mid = Math.average(low, high);
            if (_unsafeAccess(ckpts, mid).fromBlock > blockNumber) {
                high = mid;
            } else {
                low = mid + 1;
            }
        }

        return high == 0 ? 0 : _unsafeAccess(ckpts, high - 1).votes;
    }

    /**
     * @dev Delegate votes from the sender to `delegatee`.
     */
    function delegate(address delegatee) public virtual override {
        _delegate(_msgSender(), delegatee);
    }

    /**
     * @dev Delegates votes from signer to `delegatee`
     */
    function delegateBySig(
        address delegatee,
        uint256 nonce,
        uint256 expiry,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) public virtual override {
        require(block.timestamp <= expiry, "ERC20Votes: signature expired");
        address signer = ECDSA.recover(
            _hashTypedDataV4(keccak256(abi.encode(_DELEGATION_TYPEHASH, delegatee, nonce, expiry))),
            v,
            r,
            s
        );
        require(nonce == _useNonce(signer), "ERC20Votes: invalid nonce");
        _delegate(signer, delegatee);
    }

    /**
     * @dev Maximum token supply. Defaults to `type(uint224).max` (2^224^ - 1).
     */
    function _maxSupply() internal view virtual returns (uint224) {
        return type(uint224).max;
    }

    // Swapscanner removed _mint and _burn functions

    /**
     * @dev Move voting power when tokens are transferred.
     *
     * Emits a {IVotes-DelegateVotesChanged} event.
     */
    function _afterTokenTransfer(address from, address to, uint256 amount) internal virtual override {
        super._afterTokenTransfer(from, to, amount);

        _moveVotingPower(delegates(from), delegates(to), amount);
    }

    /**
     * @dev Change delegation for `delegator` to `delegatee`.
     *
     * Emits events {IVotes-DelegateChanged} and {IVotes-DelegateVotesChanged}.
     */
    function _delegate(address delegator, address delegatee) internal virtual {
        address currentDelegate = delegates(delegator);
        uint256 delegatorBalance = _votesCustomBalanceBalanceOf(delegator);
        _delegates[delegator] = delegatee;

        emit DelegateChanged(delegator, currentDelegate, delegatee);

        _moveVotingPower(currentDelegate, delegatee, delegatorBalance);
    }

    function _moveVotingPower(address src, address dst, uint256 amount) private {
        if (src != dst && amount > 0) {
            if (src != address(0)) {
                (uint256 oldWeight, uint256 newWeight) = _writeCheckpoint(_checkpoints[src], _subtract, amount);
                emit DelegateVotesChanged(src, oldWeight, newWeight);
            }

            if (dst != address(0)) {
                (uint256 oldWeight, uint256 newWeight) = _writeCheckpoint(_checkpoints[dst], _add, amount);
                emit DelegateVotesChanged(dst, oldWeight, newWeight);
            }
        }
    }

    function _writeCheckpoint(
        Checkpoint[] storage ckpts,
        function(uint256, uint256) view returns (uint256) op,
        uint256 delta
    ) private returns (uint256 oldWeight, uint256 newWeight) {
        uint256 pos = ckpts.length;

        Checkpoint memory oldCkpt = pos == 0 ? Checkpoint(0, 0) : _unsafeAccess(ckpts, pos - 1);

        oldWeight = oldCkpt.votes;
        newWeight = op(oldWeight, delta);

        if (pos > 0 && oldCkpt.fromBlock == block.number) {
            _unsafeAccess(ckpts, pos - 1).votes = SafeCast.toUint224(newWeight);
        } else {
            ckpts.push(Checkpoint({fromBlock: SafeCast.toUint32(block.number), votes: SafeCast.toUint224(newWeight)}));
        }
    }

    function _add(uint256 a, uint256 b) private pure returns (uint256) {
        return a + b;
    }

    function _subtract(uint256 a, uint256 b) private pure returns (uint256) {
        return a - b;
    }

    /**
     * @dev Access an element of the array without performing bounds check. The position is assumed to be within bounds.
     */
    function _unsafeAccess(Checkpoint[] storage ckpts, uint256 pos) private pure returns (Checkpoint storage result) {
        assembly {
            mstore(0, ckpts.slot)
            result.slot := add(keccak256(0, 0x20), pos)
        }
    }

    /// Swapscanner implemented custom functions

    function _votesCustomBalanceBalanceOf(address account) internal view virtual returns (uint256);

    function _votesCustomBalanceTotalSupply() internal view virtual returns (uint256);

    function _votesCustomBalanceMint(address /* account */, uint256 amount) internal {
        require(_votesCustomBalanceTotalSupply() <= _maxSupply(), "ERC20Votes: total supply risks overflowing votes");

        _writeCheckpoint(_totalSupplyCheckpoints, _add, amount);
    }

    function _votesCustomBalanceBurn(address /* account */, uint256 amount) internal {
        _writeCheckpoint(_totalSupplyCheckpoints, _subtract, amount);
    }
}

pragma solidity =0.8.18;

/**
 * @title ERC20ProgrammaticBalance
 * @author Swapscanner
 * @notice  This contract extends ERC20VotesCustomBalance to allow programmatic balance updates.
 *
 * @dev Balance will be calculated based on shares, which could be minted or burned.
 *
 * Extending contracts should implement the {_totalSupply} function, which should return
 * the total amount of tokens that {totalShares} represents.
 *
 * NOTE: {value} of {_beforeTokenTransfer(, , value)}, {_afterTokenTransfer(, , value)} will be
 * passed as {shares} instead of the actual amount of tokens. This is to properly support
 * checkpoint mechanism of {ERC20Votes}. BEWARE when using other ERC20 extensions that rely on
 * {value} of {_beforeTokenTransfer(, , value)} and {_afterTokenTransfer(, , value)}.
 *
 * Unlike above, {value} of {event Transfer(, , value)} will be passed as
 * the actual amount of tokens.
 */
abstract contract ERC20ProgrammaticBalance is ERC20VotesCustomBalance {
    error AmountTooSmall();
    error TransferAddressZero();
    error InsufficientBalance();
    error NotAllowed();

    mapping(address => uint256) private _shares;
    uint256 private _totalShares;

    constructor(string memory name, string memory symbol) ERC20(name, symbol) ERC20Permit(name) {}

    /// requires implementation

    /**
     * @dev This function should return the total amount of tokens that {totalShares} represents.
     */
    function _totalSupply() internal view virtual returns (uint256);

    /// implementations

    /**
     * @notice Returns the amount of shares owned by {account}.
     */
    function sharesOf(address account) public view returns (uint256) {
        return _shares[account];
    }

    /**
     * @notice Returns the total amount of shares.
     */
    function totalShares() public view returns (uint256) {
        return _totalShares;
    }

    function _burnAmount(address account, uint256 amount) internal returns (uint256 burnedAmount) {
        uint256 balance = balanceOf(account);
        uint256 currentShares = _shares[account];
        // balance == amount comparison is valid way to burn all the shares when the amount is equals
        // to the user's balance. this is to mitigate any potential rounding errors.
        // balance < amount will cause revert with {InsufficientBalance} anyways.
        // slither-disable-next-line incorrect-equality
        return
            _burnShares(
                account,
                currentShares,
                balance == amount ? currentShares : SharesMath.calculateShares(amount, _totalSupply(), _totalShares),
                amount
            );
    }

    function _burnShares(address account, uint256 shares) internal returns (uint256 burnedAmount) {
        return
            _burnShares(
                account,
                _shares[account],
                shares,
                SharesMath.calculateAmount(shares, totalSupply(), _totalShares)
            );
    }

    /**
     * @dev Burns corresponding shares for the {account} for the {amount}.
     * @param account The address to burn shares from.
     * @param currentShares The current shares of the {account}.
     * @param shares The amount of shares to burn.
     * @param amount The amount of tokens to burn.
     *
     * NOTE: Followings are not checked in this function.
     * Caller is responsible of providing a sane value:
     * - {currentShares} MUST be equal to {sharesOf(account)}.
     * - {shares} and {amount} should be in valid ratio.
     */
    function _burnShares(
        address account,
        uint256 currentShares,
        uint256 shares,
        uint256 amount
    ) private returns (uint256 burnedAmount) {
        if (shares < 1) revert AmountTooSmall();

        _beforeTokenTransfer(account, address(0), shares);

        if (currentShares < shares) revert InsufficientBalance();
        unchecked {
            _shares[account] = currentShares - shares;
            // Overflow not possible: shares <= currentShares <= totalShares
            _totalShares -= shares;
        }

        // burn
        emit Transfer(account, address(0), amount);

        _afterTokenTransfer(account, address(0), shares);

        _votesCustomBalanceBurn(account, shares);

        return amount;
    }

    /**
     * @dev Mints corresponding shares for the {recipient} for the {amount}.
     * @param recipient The address to mint shares to.
     * @param amount The amount of tokens to mint shares for.
     *
     * @dev NOTE: {_totalSupply()} must be increased at least by {amount}
     * before calling this function.
     */
    function _mintSharesForAmount(address recipient, uint256 amount) internal {
        _mintSharesForAmount(recipient, amount, _totalSupply() - amount);
    }

    /**
     * @dev Mints corresponding shares for the {recipient} for the {amount}.
     * @param recipient The address to mint shares to.
     * @param amount The amount of tokens to mint shares for.
     * @param totalSupplyOverride The total supply to use for calculating shares.
     *
     * @dev Total supply can be overridden to calculate shares based on a different total supply.
     * This is useful when the {_totalSupply()} is already updated before calling this function.
     *
     * NOTE: {totalSupplyOverride} should be less than or equal to {_totalSupply()}.
     */
    function _mintSharesForAmount(address recipient, uint256 amount, uint256 totalSupplyOverride) internal {
        if (recipient == address(0)) revert TransferAddressZero();

        uint256 shares = SharesMath.calculateShares(amount, totalSupplyOverride, _totalShares);
        if (shares < 1) revert AmountTooSmall();

        _beforeTokenTransfer(address(0), recipient, shares);

        _totalShares += shares;
        unchecked {
            // Overflow not possible: currentShare + shares is at most totalShares + shares,
            // which is checked above.
            _shares[recipient] += shares;
        }

        // mint
        emit Transfer(address(0), recipient, amount);

        _afterTokenTransfer(address(0), recipient, shares);

        _votesCustomBalanceMint(recipient, shares);
    }

    /**
     * @dev Moves {amount} of tokens from {from} to {to}.
     *
     * This internal function is equivalent to {transfer}, and can be used to
     * e.g. implement automatic token fees, slashing mechanisms, etc.
     *
     * It transfers {shares} internally, and emits a {Transfer} event with {amount}.
     *
     * Emits a {Transfer} event.
     *
     * Requirements:
     *
     * - {from} cannot be the zero address.
     * - {to} cannot be the zero address.
     * - {from} must have a balance of at least `amount`.
     */
    function _transfer(address from, address to, uint256 amount) internal virtual override {
        if (from == address(0)) revert TransferAddressZero();
        if (to == address(0)) revert TransferAddressZero();

        uint256 cachedTotalSupply = _totalSupply();
        uint256 fromShares = _shares[from];
        uint256 shares;
        // not using {balanceOf} to avoid an extra SLOAD
        // slither-disable-next-line incorrect-equality
        if (_computeBalance(fromShares, cachedTotalSupply, _totalShares) == amount) {
            // edge case: if the entire balance is being transferred,
            // the entire shares should be transferred.
            shares = _shares[from];
        } else {
            shares = SharesMath.calculateShares(amount, cachedTotalSupply, _totalShares);
        }

        _beforeTokenTransfer(from, to, shares);

        if (fromShares < shares) revert InsufficientBalance();
        unchecked {
            _shares[from] = fromShares - shares;
            // Overflow not possible: the sum of all shares is capped by totalShares,
            // and the sum is preserved by decrementing then incrementing.
            _shares[to] += shares;
        }

        emit Transfer(from, to, amount);

        _afterTokenTransfer(from, to, shares);
    }

    /// ERC20

    /**
     * @notice See {IERC20-totalSupply}.
     */
    function totalSupply() public view virtual override returns (uint256) {
        return _totalSupply();
    }

    /**
     * @notice See {IERC20-balanceOf}.
     */
    function balanceOf(address account) public view override returns (uint256) {
        return _computeBalance(_shares[account], _totalSupply(), _totalShares);
    }

    function _computeBalance(
        uint256 shares,
        uint256 totalSupplyOverride,
        uint256 totalSharesOverride
    ) internal pure returns (uint256) {
        return SharesMath.calculateAmount(shares, totalSupplyOverride, totalSharesOverride);
    }

    /// ERC20VotesCustomBalance

    function _votesCustomBalanceBalanceOf(address account) internal view override returns (uint256) {
        return _shares[account];
    }

    function _votesCustomBalanceTotalSupply() internal view override returns (uint256) {
        return _totalShares;
    }

    /// Forbidden methods

    function _mint(address, uint256) internal pure override {
        revert NotAllowed();
    }

    function _burn(address, uint256) internal pure override {
        revert NotAllowed();
    }
}

pragma solidity =0.8.18;

/**
 * @title ERC20ProgrammaticBalanceStats
 * @author Swapscanner
 * @notice This contract extends ERC20ProgrammaticBalance to emit stats events.
 *
 * {Stats} event includes the total shares and total supply of the token.
 */
abstract contract ERC20ProgrammaticBalanceStats is ERC20ProgrammaticBalance {
    event Stats(uint256 totalShares, uint256 totalSupply);

    function _emitStats() internal {
        emit Stats(totalShares(), totalSupply());
    }
}

// OpenZeppelin Contracts v4.4.1 (utils/introspection/IERC165.sol)

pragma solidity ^0.8.0;

/**
 * @dev Interface of the ERC165 standard, as defined in the
 * https://eips.ethereum.org/EIPS/eip-165[EIP].
 *
 * Implementers can declare support of contract interfaces, which can then be
 * queried by others ({ERC165Checker}).
 *
 * For an implementation, see {ERC165}.
 */
interface IERC165 {
    /**
     * @dev Returns true if this contract implements the interface defined by
     * `interfaceId`. See the corresponding
     * https://eips.ethereum.org/EIPS/eip-165#how-interfaces-are-identified[EIP section]
     * to learn more about how these ids are created.
     *
     * This function call must use less than 30 000 gas.
     */
    function supportsInterface(bytes4 interfaceId) external view returns (bool);
}

// OpenZeppelin Contracts (last updated v4.8.0) (token/ERC721/IERC721.sol)

pragma solidity ^0.8.0;

/**
 * @dev Required interface of an ERC721 compliant contract.
 */
interface IERC721 is IERC165 {
    /**
     * @dev Emitted when `tokenId` token is transferred from `from` to `to`.
     */
    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);

    /**
     * @dev Emitted when `owner` enables `approved` to manage the `tokenId` token.
     */
    event Approval(address indexed owner, address indexed approved, uint256 indexed tokenId);

    /**
     * @dev Emitted when `owner` enables or disables (`approved`) `operator` to manage all of its assets.
     */
    event ApprovalForAll(address indexed owner, address indexed operator, bool approved);

    /**
     * @dev Returns the number of tokens in ``owner``'s account.
     */
    function balanceOf(address owner) external view returns (uint256 balance);

    /**
     * @dev Returns the owner of the `tokenId` token.
     *
     * Requirements:
     *
     * - `tokenId` must exist.
     */
    function ownerOf(uint256 tokenId) external view returns (address owner);

    /**
     * @dev Safely transfers `tokenId` token from `from` to `to`.
     *
     * Requirements:
     *
     * - `from` cannot be the zero address.
     * - `to` cannot be the zero address.
     * - `tokenId` token must exist and be owned by `from`.
     * - If the caller is not `from`, it must be approved to move this token by either {approve} or {setApprovalForAll}.
     * - If `to` refers to a smart contract, it must implement {IERC721Receiver-onERC721Received}, which is called upon a safe transfer.
     *
     * Emits a {Transfer} event.
     */
    function safeTransferFrom(address from, address to, uint256 tokenId, bytes calldata data) external;

    /**
     * @dev Safely transfers `tokenId` token from `from` to `to`, checking first that contract recipients
     * are aware of the ERC721 protocol to prevent tokens from being forever locked.
     *
     * Requirements:
     *
     * - `from` cannot be the zero address.
     * - `to` cannot be the zero address.
     * - `tokenId` token must exist and be owned by `from`.
     * - If the caller is not `from`, it must have been allowed to move this token by either {approve} or {setApprovalForAll}.
     * - If `to` refers to a smart contract, it must implement {IERC721Receiver-onERC721Received}, which is called upon a safe transfer.
     *
     * Emits a {Transfer} event.
     */
    function safeTransferFrom(address from, address to, uint256 tokenId) external;

    /**
     * @dev Transfers `tokenId` token from `from` to `to`.
     *
     * WARNING: Note that the caller is responsible to confirm that the recipient is capable of receiving ERC721
     * or else they may be permanently lost. Usage of {safeTransferFrom} prevents loss, though the caller must
     * understand this adds an external call which potentially creates a reentrancy vulnerability.
     *
     * Requirements:
     *
     * - `from` cannot be the zero address.
     * - `to` cannot be the zero address.
     * - `tokenId` token must be owned by `from`.
     * - If the caller is not `from`, it must be approved to move this token by either {approve} or {setApprovalForAll}.
     *
     * Emits a {Transfer} event.
     */
    function transferFrom(address from, address to, uint256 tokenId) external;

    /**
     * @dev Gives permission to `to` to transfer `tokenId` token to another account.
     * The approval is cleared when the token is transferred.
     *
     * Only a single account can be approved at a time, so approving the zero address clears previous approvals.
     *
     * Requirements:
     *
     * - The caller must own the token or be an approved operator.
     * - `tokenId` must exist.
     *
     * Emits an {Approval} event.
     */
    function approve(address to, uint256 tokenId) external;

    /**
     * @dev Approve or remove `operator` as an operator for the caller.
     * Operators can call {transferFrom} or {safeTransferFrom} for any token owned by the caller.
     *
     * Requirements:
     *
     * - The `operator` cannot be the caller.
     *
     * Emits an {ApprovalForAll} event.
     */
    function setApprovalForAll(address operator, bool _approved) external;

    /**
     * @dev Returns the account approved for `tokenId` token.
     *
     * Requirements:
     *
     * - `tokenId` must exist.
     */
    function getApproved(uint256 tokenId) external view returns (address operator);

    /**
     * @dev Returns if the `operator` is allowed to manage all of the assets of `owner`.
     *
     * See {setApprovalForAll}
     */
    function isApprovedForAll(address owner, address operator) external view returns (bool);
}

// OpenZeppelin Contracts (last updated v4.6.0) (token/ERC721/IERC721Receiver.sol)

pragma solidity ^0.8.0;

/**
 * @title ERC721 token receiver interface
 * @dev Interface for any contract that wants to support safeTransfers
 * from ERC721 asset contracts.
 */
interface IERC721Receiver {
    /**
     * @dev Whenever an {IERC721} `tokenId` token is transferred to this contract via {IERC721-safeTransferFrom}
     * by `operator` from `from`, this function is called.
     *
     * It must return its Solidity selector to confirm the token transfer.
     * If any other value is returned or the interface is not implemented by the recipient, the transfer will be reverted.
     *
     * The selector can be obtained in Solidity with `IERC721Receiver.onERC721Received.selector`.
     */
    function onERC721Received(
        address operator,
        address from,
        uint256 tokenId,
        bytes calldata data
    ) external returns (bytes4);
}

// OpenZeppelin Contracts v4.4.1 (token/ERC721/extensions/IERC721Metadata.sol)

pragma solidity ^0.8.0;

/**
 * @title ERC-721 Non-Fungible Token Standard, optional metadata extension
 * @dev See https://eips.ethereum.org/EIPS/eip-721
 */
interface IERC721Metadata is IERC721 {
    /**
     * @dev Returns the token collection name.
     */
    function name() external view returns (string memory);

    /**
     * @dev Returns the token collection symbol.
     */
    function symbol() external view returns (string memory);

    /**
     * @dev Returns the Uniform Resource Identifier (URI) for `tokenId` token.
     */
    function tokenURI(uint256 tokenId) external view returns (string memory);
}

// OpenZeppelin Contracts (last updated v4.8.0) (utils/Address.sol)

pragma solidity ^0.8.1;

/**
 * @dev Collection of functions related to the address type
 */
library Address {
    /**
     * @dev Returns true if `account` is a contract.
     *
     * [IMPORTANT]
     * ====
     * It is unsafe to assume that an address for which this function returns
     * false is an externally-owned account (EOA) and not a contract.
     *
     * Among others, `isContract` will return false for the following
     * types of addresses:
     *
     *  - an externally-owned account
     *  - a contract in construction
     *  - an address where a contract will be created
     *  - an address where a contract lived, but was destroyed
     * ====
     *
     * [IMPORTANT]
     * ====
     * You shouldn't rely on `isContract` to protect against flash loan attacks!
     *
     * Preventing calls from contracts is highly discouraged. It breaks composability, breaks support for smart wallets
     * like Gnosis Safe, and does not provide security since it can be circumvented by calling from a contract
     * constructor.
     * ====
     */
    function isContract(address account) internal view returns (bool) {
        // This method relies on extcodesize/address.code.length, which returns 0
        // for contracts in construction, since the code is only stored at the end
        // of the constructor execution.

        return account.code.length > 0;
    }

    /**
     * @dev Replacement for Solidity's `transfer`: sends `amount` wei to
     * `recipient`, forwarding all available gas and reverting on errors.
     *
     * https://eips.ethereum.org/EIPS/eip-1884[EIP1884] increases the gas cost
     * of certain opcodes, possibly making contracts go over the 2300 gas limit
     * imposed by `transfer`, making them unable to receive funds via
     * `transfer`. {sendValue} removes this limitation.
     *
     * https://diligence.consensys.net/posts/2019/09/stop-using-soliditys-transfer-now/[Learn more].
     *
     * IMPORTANT: because control is transferred to `recipient`, care must be
     * taken to not create reentrancy vulnerabilities. Consider using
     * {ReentrancyGuard} or the
     * https://solidity.readthedocs.io/en/v0.5.11/security-considerations.html#use-the-checks-effects-interactions-pattern[checks-effects-interactions pattern].
     */
    function sendValue(address payable recipient, uint256 amount) internal {
        require(address(this).balance >= amount, "Address: insufficient balance");

        (bool success, ) = recipient.call{value: amount}("");
        require(success, "Address: unable to send value, recipient may have reverted");
    }

    /**
     * @dev Performs a Solidity function call using a low level `call`. A
     * plain `call` is an unsafe replacement for a function call: use this
     * function instead.
     *
     * If `target` reverts with a revert reason, it is bubbled up by this
     * function (like regular Solidity function calls).
     *
     * Returns the raw returned data. To convert to the expected return value,
     * use https://solidity.readthedocs.io/en/latest/units-and-global-variables.html?highlight=abi.decode#abi-encoding-and-decoding-functions[`abi.decode`].
     *
     * Requirements:
     *
     * - `target` must be a contract.
     * - calling `target` with `data` must not revert.
     *
     * _Available since v3.1._
     */
    function functionCall(address target, bytes memory data) internal returns (bytes memory) {
        return functionCallWithValue(target, data, 0, "Address: low-level call failed");
    }

    /**
     * @dev Same as {xref-Address-functionCall-address-bytes-}[`functionCall`], but with
     * `errorMessage` as a fallback revert reason when `target` reverts.
     *
     * _Available since v3.1._
     */
    function functionCall(
        address target,
        bytes memory data,
        string memory errorMessage
    ) internal returns (bytes memory) {
        return functionCallWithValue(target, data, 0, errorMessage);
    }

    /**
     * @dev Same as {xref-Address-functionCall-address-bytes-}[`functionCall`],
     * but also transferring `value` wei to `target`.
     *
     * Requirements:
     *
     * - the calling contract must have an ETH balance of at least `value`.
     * - the called Solidity function must be `payable`.
     *
     * _Available since v3.1._
     */
    function functionCallWithValue(address target, bytes memory data, uint256 value) internal returns (bytes memory) {
        return functionCallWithValue(target, data, value, "Address: low-level call with value failed");
    }

    /**
     * @dev Same as {xref-Address-functionCallWithValue-address-bytes-uint256-}[`functionCallWithValue`], but
     * with `errorMessage` as a fallback revert reason when `target` reverts.
     *
     * _Available since v3.1._
     */
    function functionCallWithValue(
        address target,
        bytes memory data,
        uint256 value,
        string memory errorMessage
    ) internal returns (bytes memory) {
        require(address(this).balance >= value, "Address: insufficient balance for call");
        (bool success, bytes memory returndata) = target.call{value: value}(data);
        return verifyCallResultFromTarget(target, success, returndata, errorMessage);
    }

    /**
     * @dev Same as {xref-Address-functionCall-address-bytes-}[`functionCall`],
     * but performing a static call.
     *
     * _Available since v3.3._
     */
    function functionStaticCall(address target, bytes memory data) internal view returns (bytes memory) {
        return functionStaticCall(target, data, "Address: low-level static call failed");
    }

    /**
     * @dev Same as {xref-Address-functionCall-address-bytes-string-}[`functionCall`],
     * but performing a static call.
     *
     * _Available since v3.3._
     */
    function functionStaticCall(
        address target,
        bytes memory data,
        string memory errorMessage
    ) internal view returns (bytes memory) {
        (bool success, bytes memory returndata) = target.staticcall(data);
        return verifyCallResultFromTarget(target, success, returndata, errorMessage);
    }

    /**
     * @dev Same as {xref-Address-functionCall-address-bytes-}[`functionCall`],
     * but performing a delegate call.
     *
     * _Available since v3.4._
     */
    function functionDelegateCall(address target, bytes memory data) internal returns (bytes memory) {
        return functionDelegateCall(target, data, "Address: low-level delegate call failed");
    }

    /**
     * @dev Same as {xref-Address-functionCall-address-bytes-string-}[`functionCall`],
     * but performing a delegate call.
     *
     * _Available since v3.4._
     */
    function functionDelegateCall(
        address target,
        bytes memory data,
        string memory errorMessage
    ) internal returns (bytes memory) {
        (bool success, bytes memory returndata) = target.delegatecall(data);
        return verifyCallResultFromTarget(target, success, returndata, errorMessage);
    }

    /**
     * @dev Tool to verify that a low level call to smart-contract was successful, and revert (either by bubbling
     * the revert reason or using the provided one) in case of unsuccessful call or if target was not a contract.
     *
     * _Available since v4.8._
     */
    function verifyCallResultFromTarget(
        address target,
        bool success,
        bytes memory returndata,
        string memory errorMessage
    ) internal view returns (bytes memory) {
        if (success) {
            if (returndata.length == 0) {
                // only check isContract if the call was successful and the return data is empty
                // otherwise we already know that it was a contract
                require(isContract(target), "Address: call to non-contract");
            }
            return returndata;
        } else {
            _revert(returndata, errorMessage);
        }
    }

    /**
     * @dev Tool to verify that a low level call was successful, and revert if it wasn't, either by bubbling the
     * revert reason or using the provided one.
     *
     * _Available since v4.3._
     */
    function verifyCallResult(
        bool success,
        bytes memory returndata,
        string memory errorMessage
    ) internal pure returns (bytes memory) {
        if (success) {
            return returndata;
        } else {
            _revert(returndata, errorMessage);
        }
    }

    function _revert(bytes memory returndata, string memory errorMessage) private pure {
        // Look for revert reason and bubble it up if present
        if (returndata.length > 0) {
            // The easiest way to bubble the revert reason is using memory via assembly
            /// @solidity memory-safe-assembly
            assembly {
                let returndata_size := mload(returndata)
                revert(add(32, returndata), returndata_size)
            }
        } else {
            revert(errorMessage);
        }
    }
}

// OpenZeppelin Contracts v4.4.1 (utils/introspection/ERC165.sol)

pragma solidity ^0.8.0;

/**
 * @dev Implementation of the {IERC165} interface.
 *
 * Contracts that want to implement ERC165 should inherit from this contract and override {supportsInterface} to check
 * for the additional interface id that will be supported. For example:
 *
 * ```solidity
 * function supportsInterface(bytes4 interfaceId) public view virtual override returns (bool) {
 *     return interfaceId == type(MyInterface).interfaceId || super.supportsInterface(interfaceId);
 * }
 * ```
 *
 * Alternatively, {ERC165Storage} provides an easier to use but more expensive implementation.
 */
abstract contract ERC165 is IERC165 {
    /**
     * @dev See {IERC165-supportsInterface}.
     */
    function supportsInterface(bytes4 interfaceId) public view virtual override returns (bool) {
        return interfaceId == type(IERC165).interfaceId;
    }
}

// OpenZeppelin Contracts (last updated v4.8.2) (token/ERC721/ERC721.sol)

pragma solidity ^0.8.0;

/**
 * @dev Implementation of https://eips.ethereum.org/EIPS/eip-721[ERC721] Non-Fungible Token Standard, including
 * the Metadata extension, but not including the Enumerable extension, which is available separately as
 * {ERC721Enumerable}.
 */
contract ERC721 is Context, ERC165, IERC721, IERC721Metadata {
    using Address for address;
    using Strings for uint256;

    // Token name
    string private _name;

    // Token symbol
    string private _symbol;

    // Mapping from token ID to owner address
    mapping(uint256 => address) private _owners;

    // Mapping owner address to token count
    mapping(address => uint256) private _balances;

    // Mapping from token ID to approved address
    mapping(uint256 => address) private _tokenApprovals;

    // Mapping from owner to operator approvals
    mapping(address => mapping(address => bool)) private _operatorApprovals;

    /**
     * @dev Initializes the contract by setting a `name` and a `symbol` to the token collection.
     */
    constructor(string memory name_, string memory symbol_) {
        _name = name_;
        _symbol = symbol_;
    }

    /**
     * @dev See {IERC165-supportsInterface}.
     */
    function supportsInterface(bytes4 interfaceId) public view virtual override(ERC165, IERC165) returns (bool) {
        return
            interfaceId == type(IERC721).interfaceId ||
            interfaceId == type(IERC721Metadata).interfaceId ||
            super.supportsInterface(interfaceId);
    }

    /**
     * @dev See {IERC721-balanceOf}.
     */
    function balanceOf(address owner) public view virtual override returns (uint256) {
        require(owner != address(0), "ERC721: address zero is not a valid owner");
        return _balances[owner];
    }

    /**
     * @dev See {IERC721-ownerOf}.
     */
    function ownerOf(uint256 tokenId) public view virtual override returns (address) {
        address owner = _ownerOf(tokenId);
        require(owner != address(0), "ERC721: invalid token ID");
        return owner;
    }

    /**
     * @dev See {IERC721Metadata-name}.
     */
    function name() public view virtual override returns (string memory) {
        return _name;
    }

    /**
     * @dev See {IERC721Metadata-symbol}.
     */
    function symbol() public view virtual override returns (string memory) {
        return _symbol;
    }

    /**
     * @dev See {IERC721Metadata-tokenURI}.
     */
    function tokenURI(uint256 tokenId) public view virtual override returns (string memory) {
        _requireMinted(tokenId);

        string memory baseURI = _baseURI();
        return bytes(baseURI).length > 0 ? string(abi.encodePacked(baseURI, tokenId.toString())) : "";
    }

    /**
     * @dev Base URI for computing {tokenURI}. If set, the resulting URI for each
     * token will be the concatenation of the `baseURI` and the `tokenId`. Empty
     * by default, can be overridden in child contracts.
     */
    function _baseURI() internal view virtual returns (string memory) {
        return "";
    }

    /**
     * @dev See {IERC721-approve}.
     */
    function approve(address to, uint256 tokenId) public virtual override {
        address owner = ERC721.ownerOf(tokenId);
        require(to != owner, "ERC721: approval to current owner");

        require(
            _msgSender() == owner || isApprovedForAll(owner, _msgSender()),
            "ERC721: approve caller is not token owner or approved for all"
        );

        _approve(to, tokenId);
    }

    /**
     * @dev See {IERC721-getApproved}.
     */
    function getApproved(uint256 tokenId) public view virtual override returns (address) {
        _requireMinted(tokenId);

        return _tokenApprovals[tokenId];
    }

    /**
     * @dev See {IERC721-setApprovalForAll}.
     */
    function setApprovalForAll(address operator, bool approved) public virtual override {
        _setApprovalForAll(_msgSender(), operator, approved);
    }

    /**
     * @dev See {IERC721-isApprovedForAll}.
     */
    function isApprovedForAll(address owner, address operator) public view virtual override returns (bool) {
        return _operatorApprovals[owner][operator];
    }

    /**
     * @dev See {IERC721-transferFrom}.
     */
    function transferFrom(address from, address to, uint256 tokenId) public virtual override {
        //solhint-disable-next-line max-line-length
        require(_isApprovedOrOwner(_msgSender(), tokenId), "ERC721: caller is not token owner or approved");

        _transfer(from, to, tokenId);
    }

    /**
     * @dev See {IERC721-safeTransferFrom}.
     */
    function safeTransferFrom(address from, address to, uint256 tokenId) public virtual override {
        safeTransferFrom(from, to, tokenId, "");
    }

    /**
     * @dev See {IERC721-safeTransferFrom}.
     */
    function safeTransferFrom(address from, address to, uint256 tokenId, bytes memory data) public virtual override {
        require(_isApprovedOrOwner(_msgSender(), tokenId), "ERC721: caller is not token owner or approved");
        _safeTransfer(from, to, tokenId, data);
    }

    /**
     * @dev Safely transfers `tokenId` token from `from` to `to`, checking first that contract recipients
     * are aware of the ERC721 protocol to prevent tokens from being forever locked.
     *
     * `data` is additional data, it has no specified format and it is sent in call to `to`.
     *
     * This internal function is equivalent to {safeTransferFrom}, and can be used to e.g.
     * implement alternative mechanisms to perform token transfer, such as signature-based.
     *
     * Requirements:
     *
     * - `from` cannot be the zero address.
     * - `to` cannot be the zero address.
     * - `tokenId` token must exist and be owned by `from`.
     * - If `to` refers to a smart contract, it must implement {IERC721Receiver-onERC721Received}, which is called upon a safe transfer.
     *
     * Emits a {Transfer} event.
     */
    function _safeTransfer(address from, address to, uint256 tokenId, bytes memory data) internal virtual {
        _transfer(from, to, tokenId);
        require(_checkOnERC721Received(from, to, tokenId, data), "ERC721: transfer to non ERC721Receiver implementer");
    }

    /**
     * @dev Returns the owner of the `tokenId`. Does NOT revert if token doesn't exist
     */
    function _ownerOf(uint256 tokenId) internal view virtual returns (address) {
        return _owners[tokenId];
    }

    /**
     * @dev Returns whether `tokenId` exists.
     *
     * Tokens can be managed by their owner or approved accounts via {approve} or {setApprovalForAll}.
     *
     * Tokens start existing when they are minted (`_mint`),
     * and stop existing when they are burned (`_burn`).
     */
    function _exists(uint256 tokenId) internal view virtual returns (bool) {
        return _ownerOf(tokenId) != address(0);
    }

    /**
     * @dev Returns whether `spender` is allowed to manage `tokenId`.
     *
     * Requirements:
     *
     * - `tokenId` must exist.
     */
    function _isApprovedOrOwner(address spender, uint256 tokenId) internal view virtual returns (bool) {
        address owner = ERC721.ownerOf(tokenId);
        return (spender == owner || isApprovedForAll(owner, spender) || getApproved(tokenId) == spender);
    }

    /**
     * @dev Safely mints `tokenId` and transfers it to `to`.
     *
     * Requirements:
     *
     * - `tokenId` must not exist.
     * - If `to` refers to a smart contract, it must implement {IERC721Receiver-onERC721Received}, which is called upon a safe transfer.
     *
     * Emits a {Transfer} event.
     */
    function _safeMint(address to, uint256 tokenId) internal virtual {
        _safeMint(to, tokenId, "");
    }

    /**
     * @dev Same as {xref-ERC721-_safeMint-address-uint256-}[`_safeMint`], with an additional `data` parameter which is
     * forwarded in {IERC721Receiver-onERC721Received} to contract recipients.
     */
    function _safeMint(address to, uint256 tokenId, bytes memory data) internal virtual {
        _mint(to, tokenId);
        require(
            _checkOnERC721Received(address(0), to, tokenId, data),
            "ERC721: transfer to non ERC721Receiver implementer"
        );
    }

    /**
     * @dev Mints `tokenId` and transfers it to `to`.
     *
     * WARNING: Usage of this method is discouraged, use {_safeMint} whenever possible
     *
     * Requirements:
     *
     * - `tokenId` must not exist.
     * - `to` cannot be the zero address.
     *
     * Emits a {Transfer} event.
     */
    function _mint(address to, uint256 tokenId) internal virtual {
        require(to != address(0), "ERC721: mint to the zero address");
        require(!_exists(tokenId), "ERC721: token already minted");

        _beforeTokenTransfer(address(0), to, tokenId, 1);

        // Check that tokenId was not minted by `_beforeTokenTransfer` hook
        require(!_exists(tokenId), "ERC721: token already minted");

        unchecked {
            // Will not overflow unless all 2**256 token ids are minted to the same owner.
            // Given that tokens are minted one by one, it is impossible in practice that
            // this ever happens. Might change if we allow batch minting.
            // The ERC fails to describe this case.
            _balances[to] += 1;
        }

        _owners[tokenId] = to;

        emit Transfer(address(0), to, tokenId);

        _afterTokenTransfer(address(0), to, tokenId, 1);
    }

    /**
     * @dev Destroys `tokenId`.
     * The approval is cleared when the token is burned.
     * This is an internal function that does not check if the sender is authorized to operate on the token.
     *
     * Requirements:
     *
     * - `tokenId` must exist.
     *
     * Emits a {Transfer} event.
     */
    function _burn(uint256 tokenId) internal virtual {
        address owner = ERC721.ownerOf(tokenId);

        _beforeTokenTransfer(owner, address(0), tokenId, 1);

        // Update ownership in case tokenId was transferred by `_beforeTokenTransfer` hook
        owner = ERC721.ownerOf(tokenId);

        // Clear approvals
        delete _tokenApprovals[tokenId];

        unchecked {
            // Cannot overflow, as that would require more tokens to be burned/transferred
            // out than the owner initially received through minting and transferring in.
            _balances[owner] -= 1;
        }
        delete _owners[tokenId];

        emit Transfer(owner, address(0), tokenId);

        _afterTokenTransfer(owner, address(0), tokenId, 1);
    }

    /**
     * @dev Transfers `tokenId` from `from` to `to`.
     *  As opposed to {transferFrom}, this imposes no restrictions on msg.sender.
     *
     * Requirements:
     *
     * - `to` cannot be the zero address.
     * - `tokenId` token must be owned by `from`.
     *
     * Emits a {Transfer} event.
     */
    function _transfer(address from, address to, uint256 tokenId) internal virtual {
        require(ERC721.ownerOf(tokenId) == from, "ERC721: transfer from incorrect owner");
        require(to != address(0), "ERC721: transfer to the zero address");

        _beforeTokenTransfer(from, to, tokenId, 1);

        // Check that tokenId was not transferred by `_beforeTokenTransfer` hook
        require(ERC721.ownerOf(tokenId) == from, "ERC721: transfer from incorrect owner");

        // Clear approvals from the previous owner
        delete _tokenApprovals[tokenId];

        unchecked {
            // `_balances[from]` cannot overflow for the same reason as described in `_burn`:
            // `from`'s balance is the number of token held, which is at least one before the current
            // transfer.
            // `_balances[to]` could overflow in the conditions described in `_mint`. That would require
            // all 2**256 token ids to be minted, which in practice is impossible.
            _balances[from] -= 1;
            _balances[to] += 1;
        }
        _owners[tokenId] = to;

        emit Transfer(from, to, tokenId);

        _afterTokenTransfer(from, to, tokenId, 1);
    }

    /**
     * @dev Approve `to` to operate on `tokenId`
     *
     * Emits an {Approval} event.
     */
    function _approve(address to, uint256 tokenId) internal virtual {
        _tokenApprovals[tokenId] = to;
        emit Approval(ERC721.ownerOf(tokenId), to, tokenId);
    }

    /**
     * @dev Approve `operator` to operate on all of `owner` tokens
     *
     * Emits an {ApprovalForAll} event.
     */
    function _setApprovalForAll(address owner, address operator, bool approved) internal virtual {
        require(owner != operator, "ERC721: approve to caller");
        _operatorApprovals[owner][operator] = approved;
        emit ApprovalForAll(owner, operator, approved);
    }

    /**
     * @dev Reverts if the `tokenId` has not been minted yet.
     */
    function _requireMinted(uint256 tokenId) internal view virtual {
        require(_exists(tokenId), "ERC721: invalid token ID");
    }

    /**
     * @dev Internal function to invoke {IERC721Receiver-onERC721Received} on a target address.
     * The call is not executed if the target address is not a contract.
     *
     * @param from address representing the previous owner of the given token ID
     * @param to target address that will receive the tokens
     * @param tokenId uint256 ID of the token to be transferred
     * @param data bytes optional data to send along with the call
     * @return bool whether the call correctly returned the expected magic value
     */
    function _checkOnERC721Received(
        address from,
        address to,
        uint256 tokenId,
        bytes memory data
    ) private returns (bool) {
        if (to.isContract()) {
            try IERC721Receiver(to).onERC721Received(_msgSender(), from, tokenId, data) returns (bytes4 retval) {
                return retval == IERC721Receiver.onERC721Received.selector;
            } catch (bytes memory reason) {
                if (reason.length == 0) {
                    revert("ERC721: transfer to non ERC721Receiver implementer");
                } else {
                    /// @solidity memory-safe-assembly
                    assembly {
                        revert(add(32, reason), mload(reason))
                    }
                }
            }
        } else {
            return true;
        }
    }

    /**
     * @dev Hook that is called before any token transfer. This includes minting and burning. If {ERC721Consecutive} is
     * used, the hook may be called as part of a consecutive (batch) mint, as indicated by `batchSize` greater than 1.
     *
     * Calling conditions:
     *
     * - When `from` and `to` are both non-zero, ``from``'s tokens will be transferred to `to`.
     * - When `from` is zero, the tokens will be minted for `to`.
     * - When `to` is zero, ``from``'s tokens will be burned.
     * - `from` and `to` are never both zero.
     * - `batchSize` is non-zero.
     *
     * To learn more about hooks, head to xref:ROOT:extending-contracts.adoc#using-hooks[Using Hooks].
     */
    function _beforeTokenTransfer(address from, address to, uint256 firstTokenId, uint256 batchSize) internal virtual {}

    /**
     * @dev Hook that is called after any token transfer. This includes minting and burning. If {ERC721Consecutive} is
     * used, the hook may be called as part of a consecutive (batch) mint, as indicated by `batchSize` greater than 1.
     *
     * Calling conditions:
     *
     * - When `from` and `to` are both non-zero, ``from``'s tokens were transferred to `to`.
     * - When `from` is zero, the tokens were minted for `to`.
     * - When `to` is zero, ``from``'s tokens were burned.
     * - `from` and `to` are never both zero.
     * - `batchSize` is non-zero.
     *
     * To learn more about hooks, head to xref:ROOT:extending-contracts.adoc#using-hooks[Using Hooks].
     */
    function _afterTokenTransfer(address from, address to, uint256 firstTokenId, uint256 batchSize) internal virtual {}

    /**
     * @dev Unsafe write access to the balances, used by extensions that "mint" tokens using an {ownerOf} override.
     *
     * WARNING: Anyone calling this MUST ensure that the balances remain consistent with the ownership. The invariant
     * being that for any address `a` the value returned by `balanceOf(a)` must be equal to the number of tokens such
     * that `ownerOf(tokenId)` is `a`.
     */
    // solhint-disable-next-line func-name-mixedcase
    function __unsafe_increaseBalance(address account, uint256 amount) internal {
        _balances[account] += amount;
    }
}

// OpenZeppelin Contracts (last updated v4.5.0) (token/ERC721/extensions/IERC721Enumerable.sol)

pragma solidity ^0.8.0;

/**
 * @title ERC-721 Non-Fungible Token Standard, optional enumeration extension
 * @dev See https://eips.ethereum.org/EIPS/eip-721
 */
interface IERC721Enumerable is IERC721 {
    /**
     * @dev Returns the total amount of tokens stored by the contract.
     */
    function totalSupply() external view returns (uint256);

    /**
     * @dev Returns a token ID owned by `owner` at a given `index` of its token list.
     * Use along with {balanceOf} to enumerate all of ``owner``'s tokens.
     */
    function tokenOfOwnerByIndex(address owner, uint256 index) external view returns (uint256);

    /**
     * @dev Returns a token ID at a given `index` of all the tokens stored by the contract.
     * Use along with {totalSupply} to enumerate all tokens.
     */
    function tokenByIndex(uint256 index) external view returns (uint256);
}

// OpenZeppelin Contracts (last updated v4.8.0) (token/ERC721/extensions/ERC721Enumerable.sol)

pragma solidity ^0.8.0;

/**
 * @dev This implements an optional extension of {ERC721} defined in the EIP that adds
 * enumerability of all the token ids in the contract as well as all token ids owned by each
 * account.
 */
abstract contract ERC721Enumerable is ERC721, IERC721Enumerable {
    // Mapping from owner to list of owned token IDs
    mapping(address => mapping(uint256 => uint256)) private _ownedTokens;

    // Mapping from token ID to index of the owner tokens list
    mapping(uint256 => uint256) private _ownedTokensIndex;

    // Array with all token ids, used for enumeration
    uint256[] private _allTokens;

    // Mapping from token id to position in the allTokens array
    mapping(uint256 => uint256) private _allTokensIndex;

    /**
     * @dev See {IERC165-supportsInterface}.
     */
    function supportsInterface(bytes4 interfaceId) public view virtual override(IERC165, ERC721) returns (bool) {
        return interfaceId == type(IERC721Enumerable).interfaceId || super.supportsInterface(interfaceId);
    }

    /**
     * @dev See {IERC721Enumerable-tokenOfOwnerByIndex}.
     */
    function tokenOfOwnerByIndex(address owner, uint256 index) public view virtual override returns (uint256) {
        require(index < ERC721.balanceOf(owner), "ERC721Enumerable: owner index out of bounds");
        return _ownedTokens[owner][index];
    }

    /**
     * @dev See {IERC721Enumerable-totalSupply}.
     */
    function totalSupply() public view virtual override returns (uint256) {
        return _allTokens.length;
    }

    /**
     * @dev See {IERC721Enumerable-tokenByIndex}.
     */
    function tokenByIndex(uint256 index) public view virtual override returns (uint256) {
        require(index < ERC721Enumerable.totalSupply(), "ERC721Enumerable: global index out of bounds");
        return _allTokens[index];
    }

    /**
     * @dev See {ERC721-_beforeTokenTransfer}.
     */
    function _beforeTokenTransfer(
        address from,
        address to,
        uint256 firstTokenId,
        uint256 batchSize
    ) internal virtual override {
        super._beforeTokenTransfer(from, to, firstTokenId, batchSize);

        if (batchSize > 1) {
            // Will only trigger during construction. Batch transferring (minting) is not available afterwards.
            revert("ERC721Enumerable: consecutive transfers not supported");
        }

        uint256 tokenId = firstTokenId;

        if (from == address(0)) {
            _addTokenToAllTokensEnumeration(tokenId);
        } else if (from != to) {
            _removeTokenFromOwnerEnumeration(from, tokenId);
        }
        if (to == address(0)) {
            _removeTokenFromAllTokensEnumeration(tokenId);
        } else if (to != from) {
            _addTokenToOwnerEnumeration(to, tokenId);
        }
    }

    /**
     * @dev Private function to add a token to this extension's ownership-tracking data structures.
     * @param to address representing the new owner of the given token ID
     * @param tokenId uint256 ID of the token to be added to the tokens list of the given address
     */
    function _addTokenToOwnerEnumeration(address to, uint256 tokenId) private {
        uint256 length = ERC721.balanceOf(to);
        _ownedTokens[to][length] = tokenId;
        _ownedTokensIndex[tokenId] = length;
    }

    /**
     * @dev Private function to add a token to this extension's token tracking data structures.
     * @param tokenId uint256 ID of the token to be added to the tokens list
     */
    function _addTokenToAllTokensEnumeration(uint256 tokenId) private {
        _allTokensIndex[tokenId] = _allTokens.length;
        _allTokens.push(tokenId);
    }

    /**
     * @dev Private function to remove a token from this extension's ownership-tracking data structures. Note that
     * while the token is not assigned a new owner, the `_ownedTokensIndex` mapping is _not_ updated: this allows for
     * gas optimizations e.g. when performing a transfer operation (avoiding double writes).
     * This has O(1) time complexity, but alters the order of the _ownedTokens array.
     * @param from address representing the previous owner of the given token ID
     * @param tokenId uint256 ID of the token to be removed from the tokens list of the given address
     */
    function _removeTokenFromOwnerEnumeration(address from, uint256 tokenId) private {
        // To prevent a gap in from's tokens array, we store the last token in the index of the token to delete, and
        // then delete the last slot (swap and pop).

        uint256 lastTokenIndex = ERC721.balanceOf(from) - 1;
        uint256 tokenIndex = _ownedTokensIndex[tokenId];

        // When the token to delete is the last token, the swap operation is unnecessary
        if (tokenIndex != lastTokenIndex) {
            uint256 lastTokenId = _ownedTokens[from][lastTokenIndex];

            _ownedTokens[from][tokenIndex] = lastTokenId; // Move the last token to the slot of the to-delete token
            _ownedTokensIndex[lastTokenId] = tokenIndex; // Update the moved token's index
        }

        // This also deletes the contents at the last position of the array
        delete _ownedTokensIndex[tokenId];
        delete _ownedTokens[from][lastTokenIndex];
    }

    /**
     * @dev Private function to remove a token from this extension's token tracking data structures.
     * This has O(1) time complexity, but alters the order of the _allTokens array.
     * @param tokenId uint256 ID of the token to be removed from the tokens list
     */
    function _removeTokenFromAllTokensEnumeration(uint256 tokenId) private {
        // To prevent a gap in the tokens array, we store the last token in the index of the token to delete, and
        // then delete the last slot (swap and pop).

        uint256 lastTokenIndex = _allTokens.length - 1;
        uint256 tokenIndex = _allTokensIndex[tokenId];

        // When the token to delete is the last token, the swap operation is unnecessary. However, since this occurs so
        // rarely (when the last minted token is burnt) that we still do the swap here to avoid the gas cost of adding
        // an 'if' statement (like in _removeTokenFromOwnerEnumeration)
        uint256 lastTokenId = _allTokens[lastTokenIndex];

        _allTokens[tokenIndex] = lastTokenId; // Move the last token to the slot of the to-delete token
        _allTokensIndex[lastTokenId] = tokenIndex; // Update the moved token's index

        // This also deletes the contents at the last position of the array
        delete _allTokensIndex[tokenId];
        _allTokens.pop();
    }
}

// OpenZeppelin Contracts (last updated v4.7.0) (utils/Base64.sol)

pragma solidity ^0.8.0;

/**
 * @dev Provides a set of functions to operate with Base64 strings.
 *
 * _Available since v4.5._
 */
library Base64 {
    /**
     * @dev Base64 Encoding/Decoding Table
     */
    string internal constant _TABLE = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

    /**
     * @dev Converts a `bytes` to its Bytes64 `string` representation.
     */
    function encode(bytes memory data) internal pure returns (string memory) {
        /**
         * Inspired by Brecht Devos (Brechtpd) implementation - MIT licence
         * https://github.com/Brechtpd/base64/blob/e78d9fd951e7b0977ddca77d92dc85183770daf4/base64.sol
         */
        if (data.length == 0) return "";

        // Loads the table into memory
        string memory table = _TABLE;

        // Encoding takes 3 bytes chunks of binary data from `bytes` data parameter
        // and split into 4 numbers of 6 bits.
        // The final Base64 length should be `bytes` data length multiplied by 4/3 rounded up
        // - `data.length + 2`  -> Round up
        // - `/ 3`              -> Number of 3-bytes chunks
        // - `4 *`              -> 4 characters for each chunk
        string memory result = new string(4 * ((data.length + 2) / 3));

        /// @solidity memory-safe-assembly
        assembly {
            // Prepare the lookup table (skip the first "length" byte)
            let tablePtr := add(table, 1)

            // Prepare result pointer, jump over length
            let resultPtr := add(result, 32)

            // Run over the input, 3 bytes at a time
            for {
                let dataPtr := data
                let endPtr := add(data, mload(data))
            } lt(dataPtr, endPtr) {

            } {
                // Advance 3 bytes
                dataPtr := add(dataPtr, 3)
                let input := mload(dataPtr)

                // To write each character, shift the 3 bytes (18 bits) chunk
                // 4 times in blocks of 6 bits for each character (18, 12, 6, 0)
                // and apply logical AND with 0x3F which is the number of
                // the previous character in the ASCII table prior to the Base64 Table
                // The result is then added to the table to get the character to write,
                // and finally write it in the result pointer but with a left shift
                // of 256 (1 byte) - 8 (1 ASCII char) = 248 bits

                mstore8(resultPtr, mload(add(tablePtr, and(shr(18, input), 0x3F))))
                resultPtr := add(resultPtr, 1) // Advance

                mstore8(resultPtr, mload(add(tablePtr, and(shr(12, input), 0x3F))))
                resultPtr := add(resultPtr, 1) // Advance

                mstore8(resultPtr, mload(add(tablePtr, and(shr(6, input), 0x3F))))
                resultPtr := add(resultPtr, 1) // Advance

                mstore8(resultPtr, mload(add(tablePtr, and(input, 0x3F))))
                resultPtr := add(resultPtr, 1) // Advance
            }

            // When data `bytes` is not exactly 3 bytes long
            // it is padded with `=` characters at the end
            switch mod(mload(data), 3)
            case 1 {
                mstore8(sub(resultPtr, 1), 0x3d)
                mstore8(sub(resultPtr, 2), 0x3d)
            }
            case 2 {
                mstore8(sub(resultPtr, 1), 0x3d)
            }
        }

        return result;
    }
}

pragma solidity >=0.6.0 <0.9.0;

// ----------------------------------------------------------------------------
// BokkyPooBah's DateTime Library v1.01
//
// A gas-efficient Solidity date and time library
//
// https://github.com/bokkypoobah/BokkyPooBahsDateTimeLibrary
//
// Tested date range 1970/01/01 to 2345/12/31
//
// Conventions:
// Unit      | Range         | Notes
// :-------- |:-------------:|:-----
// timestamp | >= 0          | Unix timestamp, number of seconds since 1970/01/01 00:00:00 UTC
// year      | 1970 ... 2345 |
// month     | 1 ... 12      |
// day       | 1 ... 31      |
// hour      | 0 ... 23      |
// minute    | 0 ... 59      |
// second    | 0 ... 59      |
// dayOfWeek | 1 ... 7       | 1 = Monday, ..., 7 = Sunday
//
//
// Enjoy. (c) BokkyPooBah / Bok Consulting Pty Ltd 2018-2019. The MIT Licence.
// ----------------------------------------------------------------------------

library BokkyPooBahsDateTimeLibrary {
    uint constant SECONDS_PER_DAY = 24 * 60 * 60;
    uint constant SECONDS_PER_HOUR = 60 * 60;
    uint constant SECONDS_PER_MINUTE = 60;
    int constant OFFSET19700101 = 2440588;

    uint constant DOW_MON = 1;
    uint constant DOW_TUE = 2;
    uint constant DOW_WED = 3;
    uint constant DOW_THU = 4;
    uint constant DOW_FRI = 5;
    uint constant DOW_SAT = 6;
    uint constant DOW_SUN = 7;

    // ------------------------------------------------------------------------
    // Calculate the number of days from 1970/01/01 to year/month/day using
    // the date conversion algorithm from
    //   https://aa.usno.navy.mil/faq/JD_formula.html
    // and subtracting the offset 2440588 so that 1970/01/01 is day 0
    //
    // days = day
    //      - 32075
    //      + 1461 * (year + 4800 + (month - 14) / 12) / 4
    //      + 367 * (month - 2 - (month - 14) / 12 * 12) / 12
    //      - 3 * ((year + 4900 + (month - 14) / 12) / 100) / 4
    //      - offset
    // ------------------------------------------------------------------------
    function _daysFromDate(uint year, uint month, uint day) internal pure returns (uint _days) {
        require(year >= 1970);
        int _year = int(year);
        int _month = int(month);
        int _day = int(day);

        int __days = _day -
            32075 +
            (1461 * (_year + 4800 + (_month - 14) / 12)) /
            4 +
            (367 * (_month - 2 - ((_month - 14) / 12) * 12)) /
            12 -
            (3 * ((_year + 4900 + (_month - 14) / 12) / 100)) /
            4 -
            OFFSET19700101;

        _days = uint(__days);
    }

    // ------------------------------------------------------------------------
    // Calculate year/month/day from the number of days since 1970/01/01 using
    // the date conversion algorithm from
    //   http://aa.usno.navy.mil/faq/docs/JD_Formula.php
    // and adding the offset 2440588 so that 1970/01/01 is day 0
    //
    // int L = days + 68569 + offset
    // int N = 4 * L / 146097
    // L = L - (146097 * N + 3) / 4
    // year = 4000 * (L + 1) / 1461001
    // L = L - 1461 * year / 4 + 31
    // month = 80 * L / 2447
    // dd = L - 2447 * month / 80
    // L = month / 11
    // month = month + 2 - 12 * L
    // year = 100 * (N - 49) + year + L
    // ------------------------------------------------------------------------
    function _daysToDate(uint _days) internal pure returns (uint year, uint month, uint day) {
        int __days = int(_days);

        int L = __days + 68569 + OFFSET19700101;
        int N = (4 * L) / 146097;
        L = L - (146097 * N + 3) / 4;
        int _year = (4000 * (L + 1)) / 1461001;
        L = L - (1461 * _year) / 4 + 31;
        int _month = (80 * L) / 2447;
        int _day = L - (2447 * _month) / 80;
        L = _month / 11;
        _month = _month + 2 - 12 * L;
        _year = 100 * (N - 49) + _year + L;

        year = uint(_year);
        month = uint(_month);
        day = uint(_day);
    }

    function timestampFromDate(uint year, uint month, uint day) internal pure returns (uint timestamp) {
        timestamp = _daysFromDate(year, month, day) * SECONDS_PER_DAY;
    }

    function timestampFromDateTime(
        uint year,
        uint month,
        uint day,
        uint hour,
        uint minute,
        uint second
    ) internal pure returns (uint timestamp) {
        timestamp =
            _daysFromDate(year, month, day) *
            SECONDS_PER_DAY +
            hour *
            SECONDS_PER_HOUR +
            minute *
            SECONDS_PER_MINUTE +
            second;
    }

    function timestampToDate(uint timestamp) internal pure returns (uint year, uint month, uint day) {
        (year, month, day) = _daysToDate(timestamp / SECONDS_PER_DAY);
    }

    function timestampToDateTime(
        uint timestamp
    ) internal pure returns (uint year, uint month, uint day, uint hour, uint minute, uint second) {
        (year, month, day) = _daysToDate(timestamp / SECONDS_PER_DAY);
        uint secs = timestamp % SECONDS_PER_DAY;
        hour = secs / SECONDS_PER_HOUR;
        secs = secs % SECONDS_PER_HOUR;
        minute = secs / SECONDS_PER_MINUTE;
        second = secs % SECONDS_PER_MINUTE;
    }

    function isValidDate(uint year, uint month, uint day) internal pure returns (bool valid) {
        if (year >= 1970 && month > 0 && month <= 12) {
            uint daysInMonth = _getDaysInMonth(year, month);
            if (day > 0 && day <= daysInMonth) {
                valid = true;
            }
        }
    }

    function isValidDateTime(
        uint year,
        uint month,
        uint day,
        uint hour,
        uint minute,
        uint second
    ) internal pure returns (bool valid) {
        if (isValidDate(year, month, day)) {
            if (hour < 24 && minute < 60 && second < 60) {
                valid = true;
            }
        }
    }

    function isLeapYear(uint timestamp) internal pure returns (bool leapYear) {
        (uint year, , ) = _daysToDate(timestamp / SECONDS_PER_DAY);
        leapYear = _isLeapYear(year);
    }

    function _isLeapYear(uint year) internal pure returns (bool leapYear) {
        leapYear = ((year % 4 == 0) && (year % 100 != 0)) || (year % 400 == 0);
    }

    function isWeekDay(uint timestamp) internal pure returns (bool weekDay) {
        weekDay = getDayOfWeek(timestamp) <= DOW_FRI;
    }

    function isWeekEnd(uint timestamp) internal pure returns (bool weekEnd) {
        weekEnd = getDayOfWeek(timestamp) >= DOW_SAT;
    }

    function getDaysInMonth(uint timestamp) internal pure returns (uint daysInMonth) {
        (uint year, uint month, ) = _daysToDate(timestamp / SECONDS_PER_DAY);
        daysInMonth = _getDaysInMonth(year, month);
    }

    function _getDaysInMonth(uint year, uint month) internal pure returns (uint daysInMonth) {
        if (month == 1 || month == 3 || month == 5 || month == 7 || month == 8 || month == 10 || month == 12) {
            daysInMonth = 31;
        } else if (month != 2) {
            daysInMonth = 30;
        } else {
            daysInMonth = _isLeapYear(year) ? 29 : 28;
        }
    }

    // 1 = Monday, 7 = Sunday
    function getDayOfWeek(uint timestamp) internal pure returns (uint dayOfWeek) {
        uint _days = timestamp / SECONDS_PER_DAY;
        dayOfWeek = ((_days + 3) % 7) + 1;
    }

    function getYear(uint timestamp) internal pure returns (uint year) {
        (year, , ) = _daysToDate(timestamp / SECONDS_PER_DAY);
    }

    function getMonth(uint timestamp) internal pure returns (uint month) {
        (, month, ) = _daysToDate(timestamp / SECONDS_PER_DAY);
    }

    function getDay(uint timestamp) internal pure returns (uint day) {
        (, , day) = _daysToDate(timestamp / SECONDS_PER_DAY);
    }

    function getHour(uint timestamp) internal pure returns (uint hour) {
        uint secs = timestamp % SECONDS_PER_DAY;
        hour = secs / SECONDS_PER_HOUR;
    }

    function getMinute(uint timestamp) internal pure returns (uint minute) {
        uint secs = timestamp % SECONDS_PER_HOUR;
        minute = secs / SECONDS_PER_MINUTE;
    }

    function getSecond(uint timestamp) internal pure returns (uint second) {
        second = timestamp % SECONDS_PER_MINUTE;
    }

    function addYears(uint timestamp, uint _years) internal pure returns (uint newTimestamp) {
        (uint year, uint month, uint day) = _daysToDate(timestamp / SECONDS_PER_DAY);
        year += _years;
        uint daysInMonth = _getDaysInMonth(year, month);
        if (day > daysInMonth) {
            day = daysInMonth;
        }
        newTimestamp = _daysFromDate(year, month, day) * SECONDS_PER_DAY + (timestamp % SECONDS_PER_DAY);
        require(newTimestamp >= timestamp);
    }

    function addMonths(uint timestamp, uint _months) internal pure returns (uint newTimestamp) {
        (uint year, uint month, uint day) = _daysToDate(timestamp / SECONDS_PER_DAY);
        month += _months;
        year += (month - 1) / 12;
        month = ((month - 1) % 12) + 1;
        uint daysInMonth = _getDaysInMonth(year, month);
        if (day > daysInMonth) {
            day = daysInMonth;
        }
        newTimestamp = _daysFromDate(year, month, day) * SECONDS_PER_DAY + (timestamp % SECONDS_PER_DAY);
        require(newTimestamp >= timestamp);
    }

    function addDays(uint timestamp, uint _days) internal pure returns (uint newTimestamp) {
        newTimestamp = timestamp + _days * SECONDS_PER_DAY;
        require(newTimestamp >= timestamp);
    }

    function addHours(uint timestamp, uint _hours) internal pure returns (uint newTimestamp) {
        newTimestamp = timestamp + _hours * SECONDS_PER_HOUR;
        require(newTimestamp >= timestamp);
    }

    function addMinutes(uint timestamp, uint _minutes) internal pure returns (uint newTimestamp) {
        newTimestamp = timestamp + _minutes * SECONDS_PER_MINUTE;
        require(newTimestamp >= timestamp);
    }

    function addSeconds(uint timestamp, uint _seconds) internal pure returns (uint newTimestamp) {
        newTimestamp = timestamp + _seconds;
        require(newTimestamp >= timestamp);
    }

    function subYears(uint timestamp, uint _years) internal pure returns (uint newTimestamp) {
        (uint year, uint month, uint day) = _daysToDate(timestamp / SECONDS_PER_DAY);
        year -= _years;
        uint daysInMonth = _getDaysInMonth(year, month);
        if (day > daysInMonth) {
            day = daysInMonth;
        }
        newTimestamp = _daysFromDate(year, month, day) * SECONDS_PER_DAY + (timestamp % SECONDS_PER_DAY);
        require(newTimestamp <= timestamp);
    }

    function subMonths(uint timestamp, uint _months) internal pure returns (uint newTimestamp) {
        (uint year, uint month, uint day) = _daysToDate(timestamp / SECONDS_PER_DAY);
        uint yearMonth = year * 12 + (month - 1) - _months;
        year = yearMonth / 12;
        month = (yearMonth % 12) + 1;
        uint daysInMonth = _getDaysInMonth(year, month);
        if (day > daysInMonth) {
            day = daysInMonth;
        }
        newTimestamp = _daysFromDate(year, month, day) * SECONDS_PER_DAY + (timestamp % SECONDS_PER_DAY);
        require(newTimestamp <= timestamp);
    }

    function subDays(uint timestamp, uint _days) internal pure returns (uint newTimestamp) {
        newTimestamp = timestamp - _days * SECONDS_PER_DAY;
        require(newTimestamp <= timestamp);
    }

    function subHours(uint timestamp, uint _hours) internal pure returns (uint newTimestamp) {
        newTimestamp = timestamp - _hours * SECONDS_PER_HOUR;
        require(newTimestamp <= timestamp);
    }

    function subMinutes(uint timestamp, uint _minutes) internal pure returns (uint newTimestamp) {
        newTimestamp = timestamp - _minutes * SECONDS_PER_MINUTE;
        require(newTimestamp <= timestamp);
    }

    function subSeconds(uint timestamp, uint _seconds) internal pure returns (uint newTimestamp) {
        newTimestamp = timestamp - _seconds;
        require(newTimestamp <= timestamp);
    }

    function diffYears(uint fromTimestamp, uint toTimestamp) internal pure returns (uint _years) {
        require(fromTimestamp <= toTimestamp);
        (uint fromYear, , ) = _daysToDate(fromTimestamp / SECONDS_PER_DAY);
        (uint toYear, , ) = _daysToDate(toTimestamp / SECONDS_PER_DAY);
        _years = toYear - fromYear;
    }

    function diffMonths(uint fromTimestamp, uint toTimestamp) internal pure returns (uint _months) {
        require(fromTimestamp <= toTimestamp);
        (uint fromYear, uint fromMonth, ) = _daysToDate(fromTimestamp / SECONDS_PER_DAY);
        (uint toYear, uint toMonth, ) = _daysToDate(toTimestamp / SECONDS_PER_DAY);
        _months = toYear * 12 + toMonth - fromYear * 12 - fromMonth;
    }

    function diffDays(uint fromTimestamp, uint toTimestamp) internal pure returns (uint _days) {
        require(fromTimestamp <= toTimestamp);
        _days = (toTimestamp - fromTimestamp) / SECONDS_PER_DAY;
    }

    function diffHours(uint fromTimestamp, uint toTimestamp) internal pure returns (uint _hours) {
        require(fromTimestamp <= toTimestamp);
        _hours = (toTimestamp - fromTimestamp) / SECONDS_PER_HOUR;
    }

    function diffMinutes(uint fromTimestamp, uint toTimestamp) internal pure returns (uint _minutes) {
        require(fromTimestamp <= toTimestamp);
        _minutes = (toTimestamp - fromTimestamp) / SECONDS_PER_MINUTE;
    }

    function diffSeconds(uint fromTimestamp, uint toTimestamp) internal pure returns (uint _seconds) {
        require(fromTimestamp <= toTimestamp);
        _seconds = toTimestamp - fromTimestamp;
    }
}

pragma solidity =0.8.18;

interface IProxyStakedKLAYClaimCheck {
    enum TokenState {
        Pending,
        Claimable,
        Transferred,
        Expired,
        Cancelled
    }
}

pragma solidity =0.8.18;

/**
 * @title Fonts
 * @author Swapscanner
 * @notice This library contains the fonts.
 *
 * Manrope:
 * https://fonts.google.com/specimen/Manrope/about
 */
library Fonts {
    // slither-disable-next-line similar-names
    string public constant MANROPE_300_SUBSET =
        "data:application/font-woff2;base64,d09GMgABAAAAABQMAA4AAAAAJYgAABOxAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAG4x4HINmBmA/U1RBVCoAgSwRCAqtEKUkC4EgAAE2AiQDgjwEIAWDdAcgGwkgdURN6oFMVTUvQbm7qrcsyyIiCoZpVxzXbgSh3UlSezCZ2ovN1j5crvbj87Xj+d9PdlJ8qY6hZabx09pQEeH7B8Ni6MUL8bFf2296opJQbyeRaJrwyJBJl8hMJ4T6/H/301sAkKRYV1cBDlFVTcWIyJ7pGBH91QBZAcCD52NuD9H/N7+OteANEtfdQhwh0TlKpoRJC5g97ddml/fF90QF0kEpXoJn80ZTySSaaCI0saQl3/9/v3p/KkHb5gxgdFEn4IiMldVmAP6mLdDlu7SmnwKlaNsBKUCVAWasiKCUt1cjJ4E1W2S3v9b26ycPDYmKNyJDprk2171MJFb7089CoZR/tL9v9hMdbIjSuWpxAPdDJZxCcarnOO/tMaX7YX/5/pEVUANHN4lJdEiHOji0/fy6eqO4dIdC2+62odhHOP2Jl+R2bkLa+d+ff98QnZyE5MjkpLSzZjbww06ukBKUftv1+7V9JyKYiCbRJhrJVIZ0mc/AOJ2UpLw+Z5lnEhSyIhWF7viBcTpQyX5johMkZiikv39Hdjn/LqXA4F4AVFbPNn8/rpZIAJPThiwcxLR6/8y0f+cyVLef2S56Ylw+07d3VYK70CnPzE4LyUwLabe6obk2XOzFzqb/jvqGmCdIeIaQRCuNyMQ6/93h618qBjsyg9elBLaVvDSnvJFtgmcyyUsSa3BxSSJarX+E9vqHRCiP33n+/Y2dz7tvjERKJGcwZGez2YO5UKqNff3/1/tv5+Yk71ud0UHuWBEVyeq7Goj1VLNiwP7e+1ITKz1ISVZaZmhyXIgQ897/v9av7tvZh1tyPf1LgmYt7Nz3ZlbuzKzqH8RsHRGPNPiJQzPT0EVDp5PolEpN2qiEVtkf054QD+/vrmV3qjTNYURubN6/ehTA1bdGc3S9Nd7L39l5n/bv4EXnXn5pGO/xeQ7GJfvXVEfFThp3zODWz2izG1n9XZAMA61hx5HB7BF32//QE2zfZQ/9LxKMrk1QF07Sr2zdsnIoxefmyRQGgNlR4ZLzwmXklrgSugiokELW5B6wTAYj70awPNAg7msnCrYiaDBThznAaff/JdEMHhG6IbPNtsLxWZsTm0fIdFEGHBdV+59jMVwkLpnL9stLkF5RiCmHLbDEBpUBQcCdvrtITEQmj1xOfIpuw8qiri6SxmVmD0cSNFAm6N3yWLPlfJu+cg4wdRdSZE0IRJkFvTjidLp6OXhksCi3dbMfWiU5ZshLAKuEM1FSJ+0Ee1pmCBp3UgvLUPzTsSO5XRUNBfPsbKpMenoqKChMaUkaqs7oYeEwMU5cvUKMCDY2cWx8fBR8ogQSaLjC0hbDorHvQGcQSZNi33uVio9GgghpC8LQZjg/l4JBhjgWFkksAoGJRInVHOYRkkFsUq828McvCxb88M2nUZ7VNcvJUhHAvfLJkqOto6unb2BobEJFO06oDHOKSVaUKROJNpxdLxJDh8rpoqadC6TzjrU7mYEXeewpu3dF9tDLHhQmkQ4II9RUZG95NlYUEfBkEUH+YJc/OFwzJ3NBEmoWNhedNBaByX/sLaf+v9IVGrRx/V8Y+9ulPMxrK6fLtJWTNrWy1Nal1N+QjPrGmFjzOjslGyXrJWtUld/ujDrpz/m4j3F8sP5+7Ub6ce/qU2FY6BXap6kND4fFFt/6LoxjD2jyoaqeuDTOBVOBqZDDZYJVtbASOufD/W9gDeOU8IOg+puQoQUH3iQKEbJwvlEQovBDQCcDhw9pONwJGBJIlSiSCipqlBl8YE99GVGO7BiGBq23eji0nhdeQlXE+8xRV+Wn3fhuEI2lDKE2lrx0oezMd+R36Eq/ZM92Bv7Yh2qGRxhs9lq8IuvNEQ19d6Y7dSidqcBOG1Mrt4kkIQZgUyFp/Cj45Gi8X0mJOxEYZ1WqCHXR+zIC89qEPUx7uR8cSep0Y8WOEzcBIiTJUqNBnynzP/Al6jRPEz9JkGrdFsObNZJo/8MrvMAzPME93MAFjnCAPexhB9s45zGYkIG1ASmX2IvkxDBcSe6prL3gLUq4QytEeSiv+UtlpAP8N/IPbylVfpLRsD1wIZ7N6IMRF9TGLDusVtZyOwYQPhGV4mZeZI9LDWoNX8giJoQcJxcFhSAyyC27g7KwbFn4qg4FZcUkF3zBdLuVRMYqVG0lbpop2+1O2Sl120o8ZWWrqkRNM6VkMA9m/r1EY1amy1eZD1MOJoIfFlv++pWu/5P9mJQEz3QiZAjp+lt6EP5JVw4EObDJhYmAJM8zfldInfMLRaUVs+7HWHr/kq6EJmV8KB+z17jHFjJmrfUnfUQQaOkZTzw+JUqSdbssJBSFLb+Sqee1rs6syTywp5sfH1MMeemFYPdQ1MY+n3F5bkYaM5lnq0f3sfxGpRPKg5qgj1u9X7T9QzkfFtvXgOnG1CvymFJiR5HsKyI9QwRpaUfqtuGsA3+BdPE4iEy3DGP8yzjU36r8Q9IhhvStWCBeviB+4cg1q8MM4iVChDrgmFhI9Y/ZBj8CTXdUctdRTkA/D6SewIuWStd5xwN+fwgFDqo0Aybi/BVfbQCADnZU4YxirHg0OKAf91TeW2YsaG3bEYHiPxSBil6IMNDHDbuplN9i6WEBamq4VPMTw2VsjfKdBlEAG4u7VKeGJHnoJC8cldGecPIWEdhUBcq6X3nvUGBgvQrfayksXSbxmrrOT/qEnn7ThFbQxmK5DgfWT2xl95kKcFhB9W5jL4gHPJjGrQncnXKMjwbBqx1U9x2DHaZxPbxMpo+f8IcAV3hFd3AQhthDsRGaptPFIkpX858eEJQiEvsEDmXm2zfy3CSIFikflFP5qQ+f8eAxAgGkG8i823mju6PtAx7kq/aWek67PTktlwVyNGNSuJ1nRuWQius4Iql9x4A0acoFXOC2IK2VtTbQYFmH6pOYrjIfGmOQGPNWr7ANsrNNpN5wx36vOMGfVjox7INdjbKbiJfQYE5BpHVgpSDQ0u2YeEjf+aJdN0l5NN8DY1HS70O8Eu0TeU7iRyPTUwdceIy7LgtVe7T7YVLtPS7Nk+nMvmk07aaiQ60HWiyPklFL6QB78FrLH2YiJhZQlJJa4kJBlPpnz4kB/UlaZrnIUSNLs4EaWGQN1bA0K6mSpVlMxSySiFjauZTLIjMpk0WmUzpLO43SWGQSJbE0/Xk/hBN/N+eh300/4XFUmLAd7Zya+z/S3oJO/PyZ//u7zqeeO/95Y+6rHZc++8cPDyuvI3E+QBjK8v5GV45r14LzLEf6IkODNqCmSirxtOH4sAAfh13q+K9nc9vEnn7odArvrx4IR7LNkMjY+zY4BtuvwzE+hDCU5f2NrizBbcH/Dx/1Fn2y6YznOgNrE9qAmkodzK8Obe2+//S+v76BYaCmUoA0PgShHqgplQCfCzF68wlX/oqEq958CWOMEKyZ1ma5L5EYuiPd3KeJNPc60mPo0T/8LIiBMmKCLZUYQBlhVTFTLDb+Twyk+zKJR/nIjDAsbFbY40s8yvSlF8c7/msl8GjnEea+PrqXrlf8yTNhn1q+4UoYMaVGt3RaYlhW9jEFCRaHiI2Wlc3SpSg/UieQjD0MbPYfRuSFJHLSshrguAyj/wPDgfJNQ/4QKnMSK+epzPg9Di2xsH9tBkeKx2jIqnKCm9t60BVARmcDcNo22HvWEUaGZ6Koi84EF1BTqUySqzCuYSkVH8jV2H2D+ZaG5Wicv1BnDwznQc0dvWtOArSIraThuWF6/LNT0BNTKHKP/dWdE+kEL9SAn24VNyI7Lk1ulcwx+NQI1Nzhy84oanQqgpx09A6etQVgbCaA7He1RJpWkrGBfL3DP5RuaFnOx/iytc7AYOHL6CJl1gByCjzIFfuf6vKxpdV6+K7tn71vKjNxO7U6hLvDj9Xtvb/316vfzcLLslVBtqFL/0+3qyQmMgfsg1KKSsHx8FCs7EbT7w+3BsVEpq+S2R+xWbmg+vNcUvbGjaOyHU3Sz/0S2yf8rvfNNMxfLE+ND8jnFhSvHekGvnqvurK4sYUMeuocHj9vT8D4UgLddndlaldygj4rWnUfw+Xq+uXawPeyZv3nUB2giNjh0jicyzOX20Cy/L8rl2DwUSItKL8uICMACwDobgmguwAHBwC8LR8ZyTnX2Ya2JocwwJWkow1fwfLF+RzwPaAFIMiVoTw5wKOqwZlK9fhYh047N3ltzVOQuuyVvNGIngDjrCydZWNxg21kTItDWKHOlCOOdlz9vk1oih3QZSe5twhmzcH95lwZ2hlcFEcfWitoZrMGvhuHFh9bMv6n5yvw0zyUuzv4f3g5/DsqXS+HvVZdnPwDIhTbDrsTqFe8Qw8AGDnhQvsKNzY/mAZBLr6VwQt6nC7pVJLsiVgz8TXZtInZJxQDqLStz0FOT4XP8F0UuqtmC+lWJh7DlkHhJHNH55HpF5vZtaWqqblzrxxAuCuFhNhxTjugEc1GI0ys3PpNzfxp5pHJuyR86nMOcOjHm0Y0CVU8d6Al/9+MHydcoIa6xzynlicLz871sO0FEi/ZwlZgVXK02umr7R/7BxPnGMCBGPnyWT8ryNuVYV7DB8htzYxguvwkdTLYEmxr2mqvHdcA09etVy9RufpyzZpScRr4MrrnEhQtn2ULb8uB8uztVba8fJ4t2DifzO11tiwjdCAVPFjhHxI8uJ4KNXXK/UP3BR0CVcEvIj7u7/V/QetxwV6Nv5tuhzwscHAxFR45aAwY1OeUZ29v0hXVs1z+XcFPri6cY2mUoVdslwlQeeuqrLRBUZkiJZ+5Gk/HufHTcddh38Rpac0cyqk1DbaXb/2KqmdRf9HLsn9b0/fydO/jeRzg+pUesVl2TrnMdmz2b+71zBLBJRo90dcUZU2poqhwclGnwCNx1hGB6hJiZ/dropMnbBpuqbrKf/+RJ6GZ4rTK77KvTap5LWefmgAvX3VCl2jrtZZ76zAmcx9ftcnsQ8Y8NthKw33WEpOMuSPn7N5cTvJ7C9BTJf3ZGMk/f1ahOw7ZIpErLhLt18TFIWsUcsVFof1a+MSd0bBe6SzJMxr4RJvHnsyT+tTYzdBJTEsVn/bnJy2cpQoLD3RJC+mc3OOcVGQbs/mxD70nF57qSNcJXt/cLyyv7Bc214/wwmdtCwFglAeMADAiGHtLoy+1/HuHPpV7/65NZB/SFnEhVupumC06GXN7MN5lQEp1z++20/vMGt9Nr/P7Lrrl9uus+brUbr620u3t1znTdanddG2lqFbU9Gcgfs+cc4NvezA7dx9Mfs+cc/1vezA7KFyE2Ysk4dmLR1jgL6BOggg6xb+8b4C3FoO6/VqbkC1ya5ib1gASMJDADH/m5HDi3/Jqd6PFgnb/4uKUS9q9UfOVKCypMVaWmMv+/mzjsk+NVt2qlQAEGycXEIgoESSKhIgiIqJEvWD/iku5FgZYubaxY7TiVK6FAVGsbexIgCPjhCbDYwiOjBEaD09QVAR3yvXeFU3LQCYCDBy1q+JBFugf0pUyxfm0fR4oF9YmBBYdikVvWWSgrPW5oyM+Sargkj+rRSb4cFqxNdTQdsU+mu3sJ6GClCMfAMx/wjNel1do8b3KcCOFZUsLM4WL120sU+rLlEqcsk5ZwfQIDPDS5SQ8zYUQumHQwExIsLxML5SUVbHFd6GksMcv/jSkNn/fUFE9WHapVgIArB9d1Af0b/m0O9FiQbt/aaPeqA/94hqXamNxssok/tb1KVI36SrmGgscStQC9C3pbZKOZVZjMbAt3D0hGz5b1sdPlxWZalIXTIRj2dWYrk1a0qEAO3jMtnMIdXAs7uJ1ryYnl8k5mbyNk8llH36eZP07CRG8tqXu7m6IIjQAMqMGQAY1Fg9kznjuhnjAcjiiwZ5UBKPaRqxvmAxmflpdhPljWsXiVcXy7rY6PLutL0JdGz0ns72hy+AL/+/oDPjNqT8NoIE0iAbTEGMofMM78geI7oPvvszQVFOYh5tO/2h7WE3MrMx/P76W9E7L7IyRC+wrbQ7jGTDrHuxVuqXyhSkMA5RimnVLN9QI0nQtib2HTwAJwhRWpRuqsS/QJj2RLykDOfa2uFq+DhkHYXv8EKL+b+Sxqv3eikC2994mPZD/KLOIApZkSLlhbz8S8UmICPR4XrmsY1G12KdT/yt7d/sxKbIHpsnrtYW6/b5VRX//ayaZdTLjooEMDBzP6e2xwnvWzJrtzIndycg+xC31NSy6EW7JNCHk800V2vi/mKNptNEstIR8E+Rs9kMhEjODNvKf14rKkL6swW2tj2VMjXX+Em0wjlihjTpB6aC72JE1qO69uNCiTpTXCSxiphcU4bYqcAu3dR/G6klo0RycBfuDluQrSICoTCMjXbC3Y7TxzxGVei3m4PX0Asv0gpSaI4yPyTDpJk3kk30VXHwWHr1IS4mRUWRElVFGqWBvrSbYGaLKqcUskUHKJNxLzHFdedgJIxXgSS7TBjzzGVZQsfSQfOKpz/604mCAs1YMKthI8HCgzkunbQLQDJuINKSlClwIOxmAEhRszJ0OCFOqWIkGGQoBxuM2qOFl70YUyVeXd7U1oM2IZjibCkZ56hQziRQuVhzaqtzOq9UoZPBK0rGuxqdWq6LmwsiVmX3ZrY9YkeJE5eiFJJuhfI0q5KqjFFVjyC62Cua/p1VzYmbhQVscADVjXYxakzLMJ0e8NeoAIY6pp2ahiVpfQjYaToYa5eGIdNUqtcISaeB2XSCXSQ4LavLe/D9pK3MyAAA=";

    // slither-disable-next-line similar-names
    string public constant MANROPE_500_SUBSET =
        "data:application/font-woff2;base64,d09GMgABAAAAAAyMAA4AAAAAF0wAAAwyAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAG4QWHIJ6BmA/U1RBVCoAeBEICptQlmYLdAABNgIkA4FkBCAFg3wHIBt5EzNSk3ogU52JMW7oj19//v3g+X//Pvd90JhV4I+V/JlA7gZi6lmpKNZZvw5cCuenvN432Szf5AucgikRlE6ZL3T22vruE+h7VOHaqzA8buvfRSRWFTJgDZiFFTPAYsPtnlGB3o9O8+BHBwT4Xt80SXefpAPcPYI9gP6C+39rqb0JMNsISc+jEpG7f+dg5t+EaC+sbi8EoOKi4yIkAFZVkeurURW2xlTrGqfq6tc+Jw+w9LMWPFdEsuFKSt/xOx9HAR6DCKFPmTZnCYnFnU01JNYUttSRiEHb8NnQpbq0qQ5nrYxiDDQcnWIecA+t8yfO4OBimAlSIH1kPhLGOk3C0tcoD4Os8gBwuUrLSeMYI2fkmpz5/8Gragwd6CUheSAhilFvlB3e4hWV7kkoDOV21tBQ2B1rJJHYhrktGIMTTfgaWBKYDdQp1QofrA5+AoaFgDYd5hJUCzt9m45iQOJfKoYXPOIO17jGBY6xh21sYDUNlFHALBQxKPT/W/g8Ni4eEUQSRTQxxOEjiImSMKYUYEsBEWgkEs88xZVYNGLkCz55hYWSMyV8WaScIYYB+GQHQfmSUid5RZy80jZPnqK2kDY0oQwgdHWkhPVwn5xBEZTQ3L7Afoc484rIe5BVdpaSPCTzyVZxYU0LU0rq6msZV1NZXkiorrW2CX9DXWstQ1oM9iML3Ye+imgL5vQ1xcym9Q0vuWV6ryGfXOKdrQ6KNYnAngR41akBRgZS/QTZdNcJkktknbSeQFGyROpUAhsCsQAMwDFJFfFc0GKB/hj09YJGVJiK+GW1wSiNwdyFQWaYX1OGPdWS7wHq48l4xwB2JJJIcCfb1yFOM4xq9fWdE2omGmfMm5b7aDfwa33vlTF70G4vILd6/5zFM+bO5A5RfzRnyb8jaoizRFuRi9rtbjRC5h6t5mKwtXdo/K6ZaO3lFS0bfan2QBnqK/tQkkASOpkZGpYYW99PyWUoeeQzkcnMYSkrRSLUDmGEw382S3jqu/JI+Sl35LZckbNyKtSW8WRmX3mGixCDeXmkSTf2Cn0fmOuBQ+ABzjuFVEOG8VLClvn0VsL/bJojaE3vp/BQPvvochOI2Z/JkJiDgVBaOCEhmFsYW5ofF8yhND8uISE/Lp8mxARz8mOL8mkwi9J8KlJRRJIIvZ0fC/uwJ9KL3QtJLGza8ekVib7+jDs/qorrRnbYLxT7pYM7PV21P2Afil3Y3hHpFLEPQ7EghSlJBBratMN1SVAPcAc+uNO7kgQxwG1b8vfiegO7xbNP8kc9D3c6DojctrWdnkf80fAvsUHkjiOFl5GV2KPrXZ5HTlaoEbpsNWVrQzwE0TTdcfQIPHrBcUxrq48h8bCqwOvcFuuLIX3YLflQQIgIZIWV/qZnjNaWxkOMvmisFRhQRnz3sqjKQ04bhJH3XqBd29UG7jjYFxG7fZqjnq4sDMRKpeAKynA3cGfplvddcozAbTuyw9X0B7xKfSP2lRAFagR9xFmX3tzecNLFAWP1M9lI9X3Zyla2C43CoR7wzMy+xg0Cdwy/QnQMLNXX3ktxk51ddV2Gr2qQwGClu6Dv53O5SFtbT0nsQQahxMB1EkFQlCqORodwZ5RpCyWgM+fV3LvppCdlGaOcLYsdUPOo1iZUAO+7V3m3UWP2ebIFm0FhZhbOrqQORoKg6lfueTkRgvY/sC8lsbCUxMNzk5ky3zeLzZJ5+xQ2RebmBDZB5u1j2ViZtw9nw2VuMsZk3lnH6mRuVrEqmZsVrELmnUWsSOZmHsuTeXsGy4CynOIjP3KKj9zIamYs8yurmXXsyzF4ne1V3jkw+927A7Mr73i/xv4d7l6urTzy8ca1o85+Q4TTH4IN9cHdgfkHPnzYdfZez7DtmP8ABIfm7l6qW/yg++EnP/ls4YknwRw4NHf371MG8P/vXxu6DF//Dp4xX/2f7/tjbeAeoCuIG6nK7fKKi+e9K3NiR/N19w6u9v35Pw8+VVgQ4jcqWspb3rCIFStAlTk0arVGeBZqTUYNhCaNxgTPQo3RpL2xTvEYJpD2FMbzGEUKGMZT9iQmCBjQm04vvnB6/j5waA7kAjCrjZAnBrTFERK2Q0rQLIqwQHZ/l+bNvXqB22xqepvN8OCza8XR599RH1oHl0XqB2S6PovcdS+r3PHCTKDY14YksEpudqXDTnbhHAUvfaR+bR3beP4ei55j21X1m7zQvLnJgL+OjRjM7/nuZfN7vnt1+N7hEcPIMeBvXvF4KjdnVrTufi4htaApKFYJSQySChJ2Y2QmJyuaDnX94ZDhDpnYLiXniZV4BbfZ0rzDsXrjBx2g3px/r7Pjk773Rzu++KRjsOHVrPgUXd3tvBjNHEghhmhrdYTqKXUVt6Vp2uE49tZ77ewG3Y3jkKbxbojTNMSJbprCISTAnlXerz0b0g0r8lcgNRc2yxue07U3vdEcuD8qz0t9d1lTxR3PZLa2PpNZcUdTWf6dxT6Rzf4tb7brmOe2ynmDdkrQsRNCW+uEwOomBc1L5fryigp9eXlZV3lFRVc5cPB/THi3s+Pj/vdH2z//pHOo/tXsBJWu7jE+WZ41kIoP0tbqcNVT6mpuU9O8w3Gs8b02doOGOAFpGoeQoOluAoc0hUNIgDJzaNRqjfAs1JqMGghNmjr/Kzg897jwbmf8n/D6zyPKbgzrT7fLxYb68awkbdAn6fSC3Nk9hA7wUvo+8pGSiUmgdFKEIymShyjJSEqKpcklJRKkuCRZUqQGzx5Mg6i8P9s+S94PsbSdfzrdl2OfLe27gWU04AWVKU7KvCoSLSxPdVLk1QBr0V+GAmjIa9OBXBGo4HP+skEcJJl5yb5yTzf5qQ6FrFMQqygOkbJUuCUVlfRXtLXVZwyoPJw3W2mW2WjtmhoehID0HESWkSO9/Io4NEfuav0KY954/ZRNykE2KamTpGWsHgH/iGbHGfvSPvvSY7+1/pbCpMwC/ZGi2RZRDmP5T15SCFJUIvb1wnFP7yCZe0aZ4/W9z+pXTlyo/UJc4BxAdiISliLIrm4MPLNPCQm8N90uFx/qxzPF2oCddHpR5uQRrPD3Uvo98lExEx1PsVIJS1EE342SDFJcgiDFRYikpAiRFKvBoujigZNDjIi58PFJsLRPqU9ANAQh75TZXIiyjquIr/1w4diBgxaM7V2udLdyUaJ6jDGqVq2qQ8aXr9e/SiNHNaORo0qVRg6jWmNHpf2lqpcsVbp6iVIlapQoXapGSUK+7ag/2eGY3iSulWPW9JrNa+/cTadOnaLfU5eaM2a7lirQ7gWGdmjbgX5pM+vPnOsqciWShtwAZcMlCW6uhd3cEkPck7CVeHzblngOguYVjs0uMXr9e2WzkzhwTHJMdkxxTHVMc0y3yzhAJZJFFnOwK0u2eLLvoXkMkldsNvJo2Of5fobGRH79Se7DKoP00JdhoqlK+hEmWq9UotYmgerkarReqGoYPMJ6oerph7kIEkRmH1ZGP4JpvRf/5Ryx26StkKN/a58gTsl5GNZHsdjwO6bR+iSOYbBpvRF/5BwMkE6sP8jN8x4xR1suV/BI89CWqxl4nhgnrskQ+ot0eUwcs6xnXnbrkiC5TI2w7dk3fUYzz6LfnKT9WiJND/esGb088HGkY+n/7v+F8yOn2gakMWRckxYgMEa51P7f/X9350ciboL5XoX0c5zT3UjS11BUncVUbixT2/DTx2OqIaBeYco0+qsxtFZtMNQ6WqsJnYMfYCoNQy2hv3qgfO4x3kWr7IpJJopJWzKCXLSb/UA5EVPMoL9MorX0x5CFaS3j1EG9MMVVDFmF/mpN+lNSiDA2iTSTAH9kimRFFKmCMCzLtWlyrnshWuNOA8k4KaNyibvI5xo0JdRrl/Fkm6gRxolEgQe7EiU5jFyo8hN1QmifaCOMqgke5BFk1h5rUE3URVCNNrSmA33oQj3VvQPtaE/vaefedKcwmc2DetGKnnSgO701yxhI+P2dyaAbPWlHJjUoT1Wq0YKu9KQb3WlDelhSF3v6/Go3uhJFHhnkI4u8deoi1KIi1ag04zCkJmuHvTrTgp6ktFFYxoEDeNOUaqLIeVeOohBR1KY9eQpvNLakI7bSain6lAYk2t6LKJJKRvRqqe3okFvdh5Z9Wyu60aXEsD07aO7fmhZk0iUKJotm+uhpuxwyAAA=";
}

pragma solidity ^0.8.18;

library EtherStrings {
    bytes32 private constant _SYMBOLS = "0123456789";
    uint64 private constant _1_ETHER = 1 ether;

    /**
     * @dev Return the log in base 10, rounded down, of a positive value.
     * Returns 0 if given 0.
     */
    function log10(uint256 value) internal pure returns (uint8) {
        uint8 result = 0;
        unchecked {
            if (value >= 10 ** 64) {
                value /= 10 ** 64;
                result += 64;
            }
            if (value >= 10 ** 32) {
                value /= 10 ** 32;
                result += 32;
            }
            if (value >= 10 ** 16) {
                value /= 10 ** 16;
                result += 16;
            }
            if (value >= 10 ** 8) {
                value /= 10 ** 8;
                result += 8;
            }
            if (value >= 10 ** 4) {
                value /= 10 ** 4;
                result += 4;
            }
            if (value >= 10 ** 2) {
                value /= 10 ** 2;
                result += 2;
            }
            if (value >= 10 ** 1) {
                result += 1;
            }
        }
        return result;
    }

    function _integerPartOf(uint256 value) private pure returns (string memory) {
        unchecked {
            uint256 ethValue = value / 1 ether;

            uint8 length = log10(ethValue) + 1;
            uint8 commaCount = (length - 1) / 3;
            uint8 bufferLength = length + commaCount;
            commaCount = 0;

            bytes memory buffer = new bytes(bufferLength);

            uint256 ptr;
            // slither-disable-next-line assembly
            assembly {
                ptr := add(buffer, add(32, bufferLength))
            }
            while (true) {
                ptr--;
                // slither-disable-next-line assembly
                assembly {
                    mstore8(ptr, byte(mod(ethValue, 10), _SYMBOLS))
                }
                ethValue /= 10;
                if (ethValue == 0) break;
                // slither-disable-next-line assembly
                assembly {
                    commaCount := addmod(commaCount, 1, 3)
                }
                if (commaCount == 0) {
                    ptr--;
                    // prepending the comma ","
                    // slither-disable-next-line assembly
                    assembly {
                        mstore8(ptr, 44)
                    }
                }
            }

            return string(buffer);
        }
    }

    function _decimalPartOf(uint256 value) private pure returns (string memory) {
        unchecked {
            uint64 ethDecimal;
            // get decimal parts
            // slither-disable-next-line assembly
            assembly {
                ethDecimal := mod(value, _1_ETHER)
            }
            if (ethDecimal == 0) {
                return "";
            }

            bytes memory buffer = new bytes(19);

            uint256 ptr;
            // slither-disable-next-line assembly
            assembly {
                ptr := add(buffer, 51)
            }
            for (uint8 i = 0; i < 18; i += 1) {
                ptr--;
                // prepending the digits
                // slither-disable-next-line assembly
                assembly {
                    mstore8(ptr, byte(mod(ethDecimal, 10), _SYMBOLS))
                }
                if (ethDecimal > 0) {
                    ethDecimal /= 10;
                }
            }

            // prepending the dot "."
            // slither-disable-next-line assembly
            assembly {
                mstore8(sub(ptr, 1), 46)
            }

            return string(buffer);
        }
    }

    function toEtherString(uint256 value) internal pure returns (string memory integerPart, string memory decimalPart) {
        unchecked {
            return (_integerPartOf(value), _decimalPartOf(value));
        }
    }
}

pragma solidity ^0.8.18;

library TimestampStrings {
    bytes32 private constant _SYMBOLS = "0123456789";

    function toUTCString(uint256 timestamp) internal pure returns (string memory) {
        unchecked {
            uint256 year;
            uint256 month;
            uint256 day;
            uint256 hour;
            uint256 minute;
            uint256 second;

            (year, month, day, hour, minute, second) = BokkyPooBahsDateTimeLibrary.timestampToDateTime(timestamp);

            bytes memory buffer = new bytes(19);

            // slither-disable-next-line assembly
            assembly {
                mstore8(add(buffer, 32), byte(div(year, 1000), _SYMBOLS))
                mstore8(add(buffer, 33), byte(mod(div(year, 100), 10), _SYMBOLS))
                mstore8(add(buffer, 34), byte(mod(div(year, 10), 10), _SYMBOLS))
                mstore8(add(buffer, 35), byte(mod(year, 10), _SYMBOLS))
                mstore8(add(buffer, 36), 0x2d)
                mstore8(add(buffer, 37), byte(div(month, 10), _SYMBOLS))
                mstore8(add(buffer, 38), byte(mod(month, 10), _SYMBOLS))
                mstore8(add(buffer, 39), 0x2d)
                mstore8(add(buffer, 40), byte(div(day, 10), _SYMBOLS))
                mstore8(add(buffer, 41), byte(mod(day, 10), _SYMBOLS))
                mstore8(add(buffer, 42), 0x20)
                mstore8(add(buffer, 43), byte(div(hour, 10), _SYMBOLS))
                mstore8(add(buffer, 44), byte(mod(hour, 10), _SYMBOLS))
                mstore8(add(buffer, 45), 0x3a)
                mstore8(add(buffer, 46), byte(div(minute, 10), _SYMBOLS))
                mstore8(add(buffer, 47), byte(mod(minute, 10), _SYMBOLS))
                mstore8(add(buffer, 48), 0x3a)
                mstore8(add(buffer, 49), byte(div(second, 10), _SYMBOLS))
                mstore8(add(buffer, 50), byte(mod(second, 10), _SYMBOLS))
            }

            return string(buffer);
        }
    }
}

pragma solidity =0.8.18;

/**
 * @title ProxyStakedKLAYClaimCheck
 * @author Swapscanner
 * @notice Claim check represents unstaking requests for {ProxyStakedKLAYUnstakeable}.
 *
 * This contract should be Ownable in order to be registered and managed on OpenSea, ...
 * Owner will not be able to do anything except for transferring ownership.
 */
contract ProxyStakedKLAYClaimCheck is IProxyStakedKLAYClaimCheck, ERC721Enumerable, Ownable {
    error NotStakedKLAY();

    ProxyStakedKLAY public immutable staking;
    string private _svgTitle;

    constructor(
        ProxyStakedKLAY _staking,
        string memory svgTitle_,
        string memory name,
        string memory symbol
    ) ERC721(name, symbol) Ownable() {
        staking = _staking;
        _svgTitle = svgTitle_;
    }

    modifier onlyStaking() {
        if (_msgSender() != address(staking)) revert NotStakedKLAY();
        _;
    }

    function mint(address to, uint256 tokenId) external onlyStaking {
        _mint(to, tokenId);
    }

    function burn(uint256 tokenId) external onlyStaking {
        _burn(tokenId);
    }

    function _tokenStateSVG(TokenState state) private pure returns (string memory svg) {
        string memory fill = "";
        string memory title = "";

        if (state == TokenState.Pending) {
            fill = "ffef5a";
            title = "Pending";
        } else if (state == TokenState.Claimable) {
            fill = "8fff5a";
            title = "Claimable";
        } else if (state == TokenState.Transferred) {
            fill = "9fa8b7";
            title = "Transferred";
        } else if (state == TokenState.Expired) {
            fill = "ff5833";
            title = "Expired";
        } else if (state == TokenState.Cancelled) {
            fill = "ff5833";
            title = "Cancelled";
        } else {
            revert("Unknown token state");
        }

        return
            string(
                abi.encodePacked(
                    '<circle cx="22" cy="125" r="2" fill="#',
                    fill,
                    '"/><text x="28" y="127" class="small">',
                    title,
                    "</text>"
                )
            );
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        uint256 stakeLockup = staking.withdrawalRequestTTL();

        uint256 value;
        uint256 withdrawableFrom;
        CNStakingInterface.WithdrawalRequestState state;

        (value, withdrawableFrom, state) = staking.withdrawalRequestInfo(tokenId);

        TokenState tokenState = TokenState.Pending;
        string memory descString = "";
        if (state == CNStakingInterface.WithdrawalRequestState.Unknown) {
            // CnStakingV2 uses block timestamp to determine the state of withdrawal request.
            // So we need to do the same here.
            // slither-disable-next-line timestamp
            if (withdrawableFrom + stakeLockup < block.timestamp) {
                tokenState = TokenState.Expired;
                descString = "Expired: claiming will re-stake the amount";
                // slither-disable-next-line timestamp
            } else if (withdrawableFrom < block.timestamp) {
                tokenState = TokenState.Claimable;
                descString = "Valid: Can be claimed";
            } else {
                tokenState = TokenState.Pending;
                descString = "Pending: cannot be claimed yet";
            }
        } else if (state == CNStakingInterface.WithdrawalRequestState.Transferred) {
            // this is an abnormal situation as token gets burned during withdrawal.
            tokenState = TokenState.Transferred;
            descString = "Already been claimed";
        } else if (state == CNStakingInterface.WithdrawalRequestState.Cancelled) {
            // this is an abnormal situation as token gets burned during withdrawal.
            tokenState = TokenState.Cancelled;
            descString = "Cancelled";
        } else {
            revert("Unknown withdrawal request state");
        }

        string memory tokenIdString = Strings.toString(tokenId);
        string memory withdrawableFromString = TimestampStrings.toUTCString(withdrawableFrom);
        string memory expiresAtString = TimestampStrings.toUTCString(withdrawableFrom + stakeLockup);
        string memory valueIntegerString;
        string memory valueDecimalString;
        (valueIntegerString, valueDecimalString) = EtherStrings.toEtherString(value);

        bytes memory svg = abi.encodePacked(
            '<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMinYMin meet" viewBox="0 0 240 240"><style>@font-face{font-family:M300;src:url(',
            Fonts.MANROPE_300_SUBSET,
            ");}@font-face{font-family:M500;src:url(",
            Fonts.MANROPE_500_SUBSET,
            ');}svg{font:10px M300;fill:#fff;letter-spacing:0.03em;}.large{font-size:20px;}.small{font-size:7px;}.ss{fill:#0d9488;}.bold{font-family:M500;}.condensed{letter-spacing:0.01em;}</style><rect width="100%" height="100%" fill="#080B11"/><rect x="20" y="136" width="200" height="1" fill="white"/><g class="large condensed ss"><rect x="20" y="15" width="200" height="2"/><text x="20" y="46">Unstaking</text><text x="20" y="72">',
            _svgTitle,
            '</text><text x="20" y="98">KLAY #',
            tokenIdString,
            "</text></g>"
        );

        svg = abi.encodePacked(
            svg,
            _tokenStateSVG(tokenState),
            '<g class="bold"><text x="20" y="157">',
            valueIntegerString,
            '</text><text x="196" y="157">KLAY</text></g><text x="20" y="168" class="small" fill="#9fa8b7">',
            valueDecimalString,
            '</text><text x="20" y="201">Claimable from</text><text x="20" y="217" class="bold">',
            withdrawableFromString,
            " UTC</text></svg>"
        );

        bytes memory json = abi.encodePacked(
            '{"name":"',
            name(),
            " #",
            tokenIdString,
            '","description":"Claim check for ',
            valueIntegerString,
            valueDecimalString,
            " KLAY. Can be claimed after ",
            withdrawableFromString,
            " UTC and expires at ",
            expiresAtString
        );

        json = abi.encodePacked(
            json,
            " UTC. Claiming after expiry will re-stake the tokens back to the owner. ",
            descString,
            '.","image":"data:image/svg+xml;base64,',
            Base64.encode(svg),
            '"}'
        );

        return string(abi.encodePacked("data:application/json;base64,", Base64.encode(json)));
    }
}

pragma solidity =0.8.18;

/**
 * @title ProxyStakedKLAY
 * @author Swapscanner
 * @notice This contract manages staked KLAY balances, and distribute rewards to the users.
 *
 * @dev
 *
 * - Reward address should be set to this contract address.
 *
 * - This contract must be registered as an admin for CN staking contract, with quorum of 1.
 *
 * - NOTE: `value` of `_beforeTokenTransfer(, , value)`, `_afterTokenTransfer(, , value)` will be
 *   passed as `shares` instead of the actual amount of tokens. This is to properly support
 *   checkpoint mechanism of `ERC20Votes`. BEWARE when using other ERC20 extensions that rely on
 *   `value` of `_beforeTokenTransfer(, , value)` and `_afterTokenTransfer(, , value)`.
 *
 * - Unlike above, `value` of `event Transfer(, , value)` will be passed as the actual amount of
 *   tokens.
 */
abstract contract ProxyStakedKLAY is
    IProxyStakedKLAY,
    FeeCalculator,
    CNStakingInterface,
    ERC20ProgrammaticBalanceStats,
    Ownable
{
    error AlreadyInitialized();

    constructor(
        address _feeTo,
        string memory name,
        string memory symbol
    ) FeeCalculator(_feeTo) ERC20ProgrammaticBalance(name, symbol) Ownable() {}

    /// implementations

    /**
     * @notice Stakes native tokens to the {cnStaking} and increases their shares accordingly.
     *
     * @dev Emits a {Transfer} event with {from} set to the zero address (minting).
     */
    function stake() public payable {
        _sweepAndStake(_msgSender(), msg.value);
    }

    /**
     * @notice Stakes native tokens to the {cnStaking} and increases {recipient}'s shares accordingly.
     *
     * @dev Emits a {Transfer} event with {from} set to the zero address (minting).
     */
    function stakeFor(address recipient) external payable {
        _sweepAndStake(recipient, msg.value);
    }

    /**
     * @notice Sweeps the entire balance of the contract and stakes it as a reward for staked assets.
     * This function assumes that the entire balance is a reward.
     */
    function sweep() public {
        _sweepAndStake(address(0), 0);
    }

    /**
     * @dev Sweeps the entire native token balance of the contract and stakes it.
     * It then settles the fee and staking amount by minting corresponding shares.
     *
     * @param stakingRecipient - The recipient of the staking amount, if any.
     * @param amountToBeStaked - The amount of native token to be staked, if any.
     */
    function _sweepAndStake(address stakingRecipient, uint256 amountToBeStaked) private {
        // _stake() must be called before _mintSharesForNativeAmount() to prevent reentrancy.
        uint256 amountToBeSweeped = address(this).balance;
        if (amountToBeSweeped < 1) return;
        _stake(amountToBeSweeped);

        uint256 feeAmount = _feeAmount(_stakedAmount() - amountToBeSweeped, amountToBeSweeped - amountToBeStaked);
        if (feeAmount > 0) {
            _mintSharesForAmount(feeTo, feeAmount, totalSupply() - feeAmount - amountToBeStaked);
        }

        if (amountToBeStaked > 0) {
            _mintSharesForAmount(stakingRecipient, amountToBeStaked);
        }

        _emitStats();
    }

    /**
     * @dev Calculates the fee amount for the given currently staked amount and reward amount.
     *
     * - If nobody staked, entire reward is considered as fee.
     * - Entire reward for the amount being unstaked is considered as fee.
     * - Fee ratio is applied to the reward for the staked amount.
     */
    function _feeAmount(uint256 stakedAmount, uint256 rewardAmount) private view returns (uint256) {
        uint256 rewardForStakedAmount = (
            // edge case: if nobody has staked yet.
            stakedAmount < 1 ? 0 : Math.mulDiv(rewardAmount, stakedAmount - _unstakingAmount(), stakedAmount)
        );

        return _calculateFee(rewardForStakedAmount) + (rewardAmount - rewardForStakedAmount);
    }

    /// required overrides for abstract contracts

    function _totalSupply() internal view override returns (uint256) {
        uint256 stakedAmount = _stakedAmount();
        uint256 unstakingAmount = _unstakingAmount();
        uint256 rewardAmount = address(this).balance;

        return stakedAmount - unstakingAmount + rewardAmount - _feeAmount(stakedAmount, rewardAmount);
    }

    function _transfer(address from, address to, uint256 amount) internal override {
        sweep();
        super._transfer(from, to, amount);
    }

    /// admin functions

    function setFee(address newFeeTo, uint16 newFeeNumerator, uint16 newFeeDenominator) public override onlyOwner {
        sweep();

        super.setFee(newFeeTo, newFeeNumerator, newFeeDenominator);
    }

    function acceptRewardAddress(address cnStakingAddress) external onlyOwner {
        _acceptRewardAddress(cnStakingAddress);
    }
}

pragma solidity =0.8.18;

/**
 * @title ProxyStakedKLAYUnstakeable
 * @author Swapscanner
 * @dev This contract implements unstaking logics for {ProxyStakedKLAY}.
 *
 * Unstaking will mint a {ProxyStakedKLAYClaimCheck} ERC721(NFT) token.
 *
 * Minted {ProxyStakedKLAYClaimCheck} token can be claimed or cancelled through this contract.
 */
abstract contract ProxyStakedKLAYUnstakeable is ProxyStakedKLAY {
    error InvalidSender();

    ProxyStakedKLAYClaimCheck public claimCheck;

    /**
     * @notice Sets the claim check contract.
     *
     * @dev This function can only be called once. It is not in the constructor since
     * we want to deploy the {ProxyStakedKLAYClaimCheck} by the EOA.
     */
    function setClaimCheck(ProxyStakedKLAYClaimCheck newClaimCheck) external onlyOwner {
        if (address(claimCheck) != address(0)) revert AlreadyInitialized();
        claimCheck = newClaimCheck;
    }

    /**
     * @notice Unstakes the given amount of KLAY, staked by the sender, and mints a claim check.
     */
    function unstake(uint256 amount) external returns (uint256 tokenId) {
        sweep();

        return _unstake(_msgSender(), _burnAmount(_msgSender(), amount));
    }

    /**
     * @notice Unstakes all KLAY, staked by the sender, and mints a claim check.
     */
    function unstakeAll() external returns (uint256 tokenId) {
        sweep();

        return _unstake(_msgSender(), _burnShares(_msgSender(), sharesOf(_msgSender())));
    }

    function _unstake(address recipient, uint256 amount) private returns (uint256 tokenId) {
        tokenId = _nextWithdrawalRequestId();

        _submitWithdrawalRequest(totalShares() < 1 ? _stakedAmount() - _unstakingAmount() : amount);

        claimCheck.mint(recipient, tokenId);
    }

    /**
     * @notice Cancels the withdrawal request and mints the staked KLAY back to the sender.
     */
    function cancel(uint256 claimCheckTokenId) external {
        _cancelWithdrawal(claimCheckTokenId);
        _processWithdrawalRequest(claimCheckTokenId);
    }

    /**
     * @notice Claims the withdrawal request and transfers the staked KLAY to the sender.
     *
     * NOTE: Claiming the expired withdrawal request will stake it back to the claim check owner.
     */
    function claim(uint256 claimCheckTokenId) external {
        _claimWithdrawal(claimCheckTokenId);
        _processWithdrawalRequest(claimCheckTokenId);
    }

    // This function is reentrancy-safe since claimCheck.burn will revert on reentrancy.
    // slither-disable-next-line reentrancy-benign
    function _processWithdrawalRequest(uint256 claimCheckTokenId) private {
        address claimCheckOwner = claimCheck.ownerOf(claimCheckTokenId);
        if (
            _msgSender() != claimCheckOwner &&
            !claimCheck.isApprovedForAll(claimCheckOwner, _msgSender()) &&
            claimCheck.getApproved(claimCheckTokenId) != _msgSender()
        ) revert PermissionDenied();

        claimCheck.burn(claimCheckTokenId);

        uint256 amount;
        WithdrawalRequestState state;
        (amount, , state) = withdrawalRequestInfo(claimCheckTokenId);

        if (state == WithdrawalRequestState.Cancelled) {
            _mintSharesForAmount(claimCheckOwner, amount);
        } else if (state == WithdrawalRequestState.Transferred) {
            // reentrancy is guarded by the _cancelWithdrawal/_claimWithdrawal, which will eventually
            // call CnStakingV2, which will revert on reentrancy.
            // slither-disable-next-line reentrancy-benign
            Address.sendValue(payable(claimCheckOwner), amount);
        } else {
            revert InvalidState();
        }

        sweep();
    }

    receive() external payable virtual {
        if (_msgSender() != _cnStaking()) revert InvalidSender();
    }
}

pragma solidity =0.8.18;

/**
 * @title CNStakedKLAYV2
 * @author Swapscanner
 * @dev An entrypoint contract for Swapscanner KLAY staking protocol.
 *
 * This contract is to be used with {CnStakingV2}, an updated version of {CnStakingContract}.
 */
contract CNStakedKLAYV2 is ProxyStakedKLAYUnstakeable, CNStakingV2Interface {
    constructor(
        string memory name,
        string memory symbol,
        address _feeTo,
        CnStakingV2 newCnStaking
    ) CNStakingV2Interface(newCnStaking) ProxyStakedKLAY(_feeTo, name, symbol) {}
}

pragma solidity >=0.8.0 <0.9.0;

contract GCKLAYV2 is CNStakedKLAYV2 {
    constructor(
        address _feeTo,
        CnStakingV2 _cnStaking
    ) CNStakedKLAYV2("Governance Council KLAY", "GCKLAY", _feeTo, _cnStaking) {}
}
