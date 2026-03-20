// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title MockstKAIA
 * @dev Mock implementation of ILiarStakingToken for testing purposes
 * Simulates stKAIA liquid staking token functionality
 */
contract MockstKAIA is ERC20, Ownable, Pausable, ReentrancyGuard, AccessControl {
    // DEFAULT_ADMIN_ROLE is already defined in AccessControl as 0x00
    bytes32 public constant STAKING_MANAGER = keccak256("STAKING_MANAGER");
    bytes32 public constant STAKING_PAUSE = keccak256("STAKING_PAUSE");
    address public constant ZERO_ADDRESS = address(0);
    uint8 public constant DECIMALS = 18;

    address private nodeControllerAddress;
    address private treasuryAddress;
    uint256 private feeRatio = 100; // 1% fee (10000 = 100%)
    uint256 private ratio = 1.15e18; // Initial exchange rate 1.15 KAIA per stKAIA
    uint256 private totalStakingAmount;
    uint256 private totalRewardAmount;

    mapping(address => uint256) private stakingBalance;

    // Track deposits for mock claim functionality
    mapping(address => uint256[]) private userDeposits;
    mapping(uint256 => uint256) private depositAmounts;
    uint256 private depositCounter;

    bool private initialized;

    // Events from ILiarStakingToken
    event ChangeReward(
        uint256 indexed changeRewardCount,
        uint256 totalStaking,
        uint256 totalReward,
        uint256 totalRemainReward,
        uint256 currentReward,
        uint256 ratio
    );
    event Claimed(address indexed user, uint256 amount);
    event StakingChanged(address indexed user, uint256 amount, uint256 stakingToken);

    constructor() ERC20("Mocked stKAIA", "stKAIA") Ownable(msg.sender) {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);

        // Initialize with default values
        initialize(
            "Mocked stKAIA",
            "stKAIA",
            msg.sender,
            address(0), // nodeControllerAddress can be set later
            address(0) // treasuryAddress can be set later
        );
    }

    function initialize(
        string memory _name,
        string memory _symbol,
        address _owner,
        address _nodeControllerAddress,
        address _treasuryAddress
    ) public {
        require(!initialized, "Already initialized");
        initialized = true;

        nodeControllerAddress = _nodeControllerAddress;
        treasuryAddress = _treasuryAddress;

        // Only transfer ownership if not already the owner
        if (_owner != owner()) {
            _transferOwnership(_owner);
            _grantRole(DEFAULT_ADMIN_ROLE, _owner);
        }
    }

    function stake(address stakeNode) public payable nonReentrant whenNotPaused {
        require(msg.value > 0, "MockstKAIA: stake amount must be greater than 0");

        // Calculate shares based on current ratio
        uint256 shares = getRatioStakingTokenByNativeToken(msg.value);

        // Apply fee if set
        if (feeRatio > 0 && treasuryAddress != address(0)) {
            uint256 feeAmount = (shares * feeRatio) / 10000;
            uint256 userShares = shares - feeAmount;

            _mint(msg.sender, userShares);
            _mint(treasuryAddress, feeAmount);

            stakingBalance[msg.sender] += userShares;
            totalStakingAmount += msg.value;

            // Track deposit for mock claim functionality
            userDeposits[msg.sender].push(depositCounter);
            depositAmounts[depositCounter] = msg.value;
            depositCounter++;

            emit StakingChanged(msg.sender, msg.value, userShares);
        } else {
            _mint(msg.sender, shares);
            stakingBalance[msg.sender] += shares;
            totalStakingAmount += msg.value;

            // Track deposit
            userDeposits[msg.sender].push(depositCounter);
            depositAmounts[depositCounter] = msg.value;
            depositCounter++;

            emit StakingChanged(msg.sender, msg.value, shares);
        }
    }

    function stakeForMany(address[] calldata accounts) external payable {
        uint256 shares = getRatioStakingTokenByNativeToken(msg.value);
        if (feeRatio > 0 && treasuryAddress != address(0)) {
            uint256 feeAmount = (shares * feeRatio) / 10000;
            shares = shares - feeAmount;
        }
        uint256 sharesPerAccount = shares / accounts.length;

        stake(address(0));

        for (uint256 i; i < accounts.length; i++) {
            _burn(msg.sender, sharesPerAccount);
            _mint(accounts[i], sharesPerAccount);
        }
    }

    function setRatio(uint256 newRatio) external {
        require(newRatio > 0, "MockstKAIA: ratio must be greater than 0");
        ratio = newRatio;
    }

    // Mock mint function for testing purposes
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function unstake(address stakeNode, uint256 stakingTokenAmount) external nonReentrant whenNotPaused {
        require(balanceOf(msg.sender) >= stakingTokenAmount, "MockstKAIA: insufficient balance");

        // Calculate native tokens to return
        uint256 nativeAmount = getRatioNativeTokenByStakingToken(stakingTokenAmount);
        require(address(this).balance >= nativeAmount, "MockstKAIA: insufficient contract balance");

        // Burn the staking tokens
        _burn(msg.sender, stakingTokenAmount);
        stakingBalance[msg.sender] -= stakingTokenAmount;
        totalStakingAmount -= nativeAmount;

        // Transfer native tokens back to user
        payable(msg.sender).transfer(nativeAmount);

        emit StakingChanged(msg.sender, nativeAmount, stakingTokenAmount);
    }

    function claim(uint256 index) external nonReentrant whenNotPaused {
        require(index < userDeposits[msg.sender].length, "MockstKAIA: invalid index");

        // Mock claim implementation - in production this would handle reward distribution
        uint256 depositId = userDeposits[msg.sender][index];
        uint256 amount = depositAmounts[depositId];

        // Simulate some reward (0.01% of deposit amount for testing)
        uint256 rewardAmount = (amount * 1) / 10000;

        if (rewardAmount > 0 && address(this).balance >= rewardAmount) {
            payable(msg.sender).transfer(rewardAmount);
            emit Claimed(msg.sender, rewardAmount);
        }
    }

    function changeRatio(uint256 totalRemainReward, uint256 currentReward) external {
        // Update the exchange ratio based on rewards
        totalRewardAmount = totalRemainReward + currentReward;

        // Adjust ratio based on rewards (simplified calculation)
        if (totalSupply() > 0) {
            ratio = ((totalStakingAmount + totalRewardAmount) * 1e18) / totalSupply();
        }

        emit ChangeReward(
            depositCounter,
            totalStakingAmount,
            totalRewardAmount,
            totalRemainReward,
            currentReward,
            ratio
        );
    }

    // View functions
    function getRatioStakingTokenByNativeToken(uint256 amount) public view returns (uint256) {
        return (amount * 1e18) / ratio;
    }

    function getRatioNativeTokenByStakingToken(uint256 amount) public view returns (uint256) {
        return (amount * ratio) / 1e18;
    }

    function getRatio() external view returns (uint256) {
        return ratio;
    }

    function getFeeRatio() external view returns (uint256) {
        return feeRatio;
    }

    function getNodeControllerAddress() external view returns (address) {
        return nodeControllerAddress;
    }

    function getTotalReward() external view returns (uint256) {
        return totalRewardAmount;
    }

    function getTreasuryAddress() external view returns (address) {
        return treasuryAddress;
    }

    function stakingOf(address account) external view returns (uint256) {
        return stakingBalance[account];
    }

    function totalReward() external view returns (uint256) {
        return totalRewardAmount;
    }

    function totalStaking() external view returns (uint256) {
        return totalStakingAmount;
    }

    function totalSupplyReward() external view returns (uint256) {
        return totalRewardAmount;
    }

    function totalSupplyStaking() external view returns (uint256) {
        return totalStakingAmount;
    }

    // Admin functions
    function setFeeRatio(uint256 _feeRatio) external {
        require(_feeRatio <= 10000, "MockstKAIA: fee ratio must be <= 10000");
        feeRatio = _feeRatio;
    }

    function setNodeControllerAddress(address _nodeControllerAddress) external {
        nodeControllerAddress = _nodeControllerAddress;
    }

    function setTreasuryAddress(address _treasuryAddress) external {
        treasuryAddress = _treasuryAddress;
    }

    // Access control functions
    function addRole(bytes32 role, address account) external {
        require(hasRole(DEFAULT_ADMIN_ROLE, msg.sender), "MockstKAIA: must have admin role");
        grantRole(role, account);
    }

    // Pausable functions
    function pause() external {
        require(hasRole(STAKING_PAUSE, msg.sender) || owner() == msg.sender, "MockstKAIA: unauthorized");
        _pause();
    }

    function unpause() external {
        require(hasRole(STAKING_PAUSE, msg.sender) || owner() == msg.sender, "MockstKAIA: unauthorized");
        _unpause();
    }

    // Required overrides for multiple inheritance
    function supportsInterface(bytes4 interfaceId) public view override(AccessControl) returns (bool) {
        return super.supportsInterface(interfaceId);
    }

    // Override decimals to ensure 18 decimals
    function decimals() public pure override(ERC20) returns (uint8) {
        return DECIMALS;
    }

    function name() public view override(ERC20) returns (string memory) {
        return super.name();
    }

    function symbol() public view override(ERC20) returns (string memory) {
        return super.symbol();
    }

    function totalSupply() public view override(ERC20) returns (uint256) {
        return super.totalSupply();
    }

    function balanceOf(address account) public view override(ERC20) returns (uint256) {
        return super.balanceOf(account);
    }

    function transfer(address to, uint256 value) public override(ERC20) returns (bool) {
        return super.transfer(to, value);
    }

    function allowance(address _owner, address spender) public view override(ERC20) returns (uint256) {
        return super.allowance(_owner, spender);
    }

    function approve(address spender, uint256 value) public override(ERC20) returns (bool) {
        return super.approve(spender, value);
    }

    function transferFrom(address from, address to, uint256 value) public override(ERC20) returns (bool) {
        return super.transferFrom(from, to, value);
    }

    function renounceOwnership() public override(Ownable) onlyOwner {
        super.renounceOwnership();
    }

    function transferOwnership(address newOwner) public override(Ownable) onlyOwner {
        super.transferOwnership(newOwner);
    }

    function owner() public view override(Ownable) returns (address) {
        return super.owner();
    }

    function paused() public view override(Pausable) returns (bool) {
        return super.paused();
    }

    function grantRole(bytes32 role, address account) public override(AccessControl) {
        super.grantRole(role, account);
    }

    function revokeRole(bytes32 role, address account) public override(AccessControl) {
        super.revokeRole(role, account);
    }

    function renounceRole(bytes32 role, address callerConfirmation) public override(AccessControl) {
        super.renounceRole(role, callerConfirmation);
    }

    function hasRole(bytes32 role, address account) public view override(AccessControl) returns (bool) {
        return super.hasRole(role, account);
    }

    function getRoleAdmin(bytes32 role) public view override(AccessControl) returns (bytes32) {
        return super.getRoleAdmin(role);
    }

    // Receive function to accept ETH
    receive() external payable {
        // Accept ETH for the contract
    }
}
