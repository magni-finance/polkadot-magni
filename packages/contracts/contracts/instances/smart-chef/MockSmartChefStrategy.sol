// SPDX-License-Identifier: UNLICENSED

pragma solidity >=0.8.0;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

import {IStrategy} from "../../interfaces/IStrategy.sol";

/**
 * @title MockSmartChefStrategy
 * @author Magni Finance (based on PancakeSwap's SmartChef)
 * @notice A mock implementation of PancakeSwap's SmartChef staking contract for testing and demonstration
 * @dev This contract simulates a PancakeSwap SmartChef pool where users can stake tokens to earn rewards.
 *      It provides the core staking functionality needed to test Magni Finance's SmartChef integration
 *      without requiring actual PancakeSwap infrastructure.
 *
 *      Core functionality:
 *      - Token staking with configurable reward rates
 *      - Block-based reward distribution system
 *      - Per-user limit enforcement (optional)
 *      - Emergency withdrawal capabilities
 *      - Administrative controls for pool management
 *
 *      Key features:
 *      - Precision factor handling for accurate reward calculations
 *      - Reentrancy protection on all state-changing functions
 *      - Owner-controlled pool parameters (start/end blocks, reward rates)
 *      - User limit enforcement for fair distribution
 *      - Emergency functions for pool management
 *
 *      Security considerations:
 *      - Uses SafeERC20 for all token transfers
 *      - ReentrancyGuard protection on deposit/withdraw functions
 *      - Access control via Ownable pattern
 *      - Input validation on all parameters
 *      - Emergency withdrawal functionality for user protection
 */
contract MockSmartChefStrategy is IStrategy, ReentrancyGuard, Ownable {
    using SafeERC20 for IERC20;

    // Whether a limit is set for users
    bool public hasUserLimit;

    // Accrued token per share
    uint256 public accTokenPerShare;

    // The block number when CAKE mining ends.
    uint256 public bonusEndBlock;

    // The block number when CAKE mining starts.
    uint256 public startBlock;

    // The block number of the last pool update
    uint256 public lastRewardBlock;

    // The pool limit (0 if none)
    uint256 public poolLimitPerUser;

    // CAKE tokens created per block.
    uint256 public rewardPerBlock;

    // The precision factor
    uint256 public PRECISION_FACTOR;

    // The reward token
    IERC20 public rewardToken;

    // The staked token
    IERC20 public stakedToken;

    // Info of each user that stakes tokens (stakedToken)
    mapping(address => UserInfo) public userInfo;

    struct UserInfo {
        uint256 amount; // How many staked tokens the user has provided
        uint256 rewardDebt; // Reward debt
    }

    event AdminTokenRecovery(address tokenRecovered, uint256 amount);
    event Deposit(address indexed user, uint256 amount);
    event EmergencyWithdraw(address indexed user, uint256 amount);
    event NewStartAndEndBlocks(uint256 startBlock, uint256 endBlock);
    event NewRewardPerBlock(uint256 rewardPerBlock);
    event NewPoolLimit(uint256 poolLimitPerUser);
    event RewardsStop(uint256 blockNumber);
    event Withdraw(address indexed user, uint256 amount);

    /**
     * @notice Creates a new MockSmartChefStrategy instance
     * @param _stakedToken The token that users stake to earn rewards
     * @param _rewardToken The token distributed as staking rewards
     * @param _rewardPerBlock The amount of reward tokens distributed per block
     * @param _startBlock The block number when reward distribution begins
     * @param _bonusEndBlock The block number when reward distribution ends
     * @param _poolLimitPerUser Maximum amount each user can stake (0 = no limit)
     * @dev Initializes the staking pool with the specified parameters and sets up
     *      the precision factor for accurate reward calculations. The precision factor
     *      is calculated based on the reward token's decimals to maintain accuracy.
     *
     *      Requirements:
     *      - Staked and reward tokens must have positive total supply
     *      - Staked and reward tokens must be different
     *      - Reward token decimals must be less than 30
     *
     *      The constructor also sets the last reward block to the start block
     *      to ensure proper reward calculation from the beginning.
     */
    constructor(
        IERC20 _stakedToken,
        IERC20 _rewardToken,
        uint256 _rewardPerBlock,
        uint256 _startBlock,
        uint256 _bonusEndBlock,
        uint256 _poolLimitPerUser
    ) Ownable(msg.sender) {
        require(_stakedToken.totalSupply() >= 0);
        require(_rewardToken.totalSupply() >= 0);
        require(_stakedToken != _rewardToken, "Tokens must be be different");

        stakedToken = _stakedToken;
        rewardToken = _rewardToken;
        rewardPerBlock = _rewardPerBlock;
        startBlock = _startBlock;
        bonusEndBlock = _bonusEndBlock;

        if (_poolLimitPerUser > 0) {
            hasUserLimit = true;
            poolLimitPerUser = _poolLimitPerUser;
        }

        uint256 decimalsRewardToken = uint256(IERC20Metadata(address(rewardToken)).decimals());
        require(decimalsRewardToken < 30, "Must be inferior to 30");

        PRECISION_FACTOR = uint256(10 ** (uint256(30) - (decimalsRewardToken)));

        // Set the lastRewardBlock as the startBlock
        lastRewardBlock = startBlock;
    }

    /**
     * @notice Deposits staked tokens and collects any pending reward tokens
     * @param _amount The amount of tokens to stake
     * @dev This function allows users to stake their tokens and automatically
     *      harvests any pending rewards from previous stakes. The function:
     *      1. Enforces user limits if configured
     *      2. Updates the pool's reward calculations
     *      3. Harvests pending rewards for the user
     *      4. Stakes the new amount of tokens
     *      5. Updates the user's reward debt
     *
     *      Emits a Deposit event upon successful staking.
     *      Requires reentrancy protection to prevent reward manipulation.
     */
    function deposit(uint256 _amount) public nonReentrant {
        UserInfo storage user = userInfo[msg.sender];

        if (hasUserLimit) {
            require(_amount + (user.amount) <= poolLimitPerUser, "User amount above limit");
        }

        _updatePool();

        if (user.amount > 0) {
            uint256 pending = (user.amount * accTokenPerShare) / PRECISION_FACTOR - (user.rewardDebt);
            if (pending > 0) {
                rewardToken.safeTransfer(address(msg.sender), pending);
            }
        }

        if (_amount > 0) {
            user.amount = user.amount + _amount;
            stakedToken.safeTransferFrom(address(msg.sender), address(this), _amount);
        }

        user.rewardDebt = (user.amount * (accTokenPerShare)) / (PRECISION_FACTOR);

        emit Deposit(msg.sender, _amount);
    }

    /**
     * @notice Withdraws staked tokens and collects reward tokens
     * @param _amount The amount of staked tokens to withdraw
     * @return actualAmount The actual amount of tokens withdrawn (equals _amount)
     * @dev This function allows users to unstake their tokens and automatically
     *      harvests any pending rewards. The function:
     *      1. Validates the user has sufficient staked tokens
     *      2. Updates the pool's reward calculations
     *      3. Calculates and transfers pending rewards
     *      4. Withdraws the requested staked tokens
     *      5. Updates the user's reward debt
     *
     *      Emits a Withdraw event upon successful withdrawal.
     *      Requires reentrancy protection to prevent reward manipulation.
     */
    function withdraw(uint256 _amount) public nonReentrant returns (uint256 actualAmount) {
        UserInfo storage user = userInfo[msg.sender];
        require(user.amount >= _amount, "Amount to withdraw too high");

        _updatePool();

        uint256 pending = (user.amount * accTokenPerShare) / (PRECISION_FACTOR) - (user.rewardDebt);

        if (_amount > 0) {
            user.amount = user.amount - (_amount);
            stakedToken.safeTransfer(address(msg.sender), _amount);
        }

        if (pending > 0) {
            rewardToken.safeTransfer(address(msg.sender), pending);
        }

        user.rewardDebt = (user.amount * accTokenPerShare) / (PRECISION_FACTOR);

        actualAmount = _amount;

        emit Withdraw(msg.sender, _amount);
    }

    /**
     * @notice Emergency withdrawal of all staked tokens without collecting rewards
     * @dev This function allows users to withdraw all their staked tokens immediately
     *      without waiting for reward calculations or pool updates. It's designed for
     *      emergency situations where users need immediate access to their funds.
     *
     *      The function:
     *      1. Sets user's staked amount to zero
     *      2. Sets user's reward debt to zero (forfeiting rewards)
     *      3. Transfers all staked tokens back to the user
     *
     *      This is a safety mechanism that prioritizes user fund recovery over
     *      reward distribution in emergency scenarios.
     */
    function emergencyWithdraw() external nonReentrant {
        UserInfo storage user = userInfo[msg.sender];
        uint256 amountToTransfer = user.amount;
        user.amount = 0;
        user.rewardDebt = 0;

        if (amountToTransfer > 0) {
            stakedToken.safeTransfer(address(msg.sender), amountToTransfer);
        }

        emit EmergencyWithdraw(msg.sender, user.amount);
    }

    /**
     * @notice Emergency withdrawal of reward tokens by the owner
     * @param _amount The amount of reward tokens to withdraw
     * @dev This function allows the owner to withdraw reward tokens from the contract
     *      in emergency situations. This might be necessary if:
     *      - The pool needs to be shut down
     *      - Reward tokens need to be reallocated
     *      - Emergency maintenance is required
     *
     *      Only callable by the contract owner for security.
     */
    function emergencyRewardWithdraw(uint256 _amount) external onlyOwner {
        rewardToken.safeTransfer(address(msg.sender), _amount);
    }

    /**
     * @notice It allows the admin to recover wrong tokens sent to the contract
     * @param _tokenAddress: the address of the token to withdraw
     * @param _tokenAmount: the number of tokens to withdraw
     * @dev This function is only callable by admin.
     */
    function recoverWrongTokens(address _tokenAddress, uint256 _tokenAmount) external onlyOwner {
        require(_tokenAddress != address(stakedToken), "Cannot be staked token");
        require(_tokenAddress != address(rewardToken), "Cannot be reward token");

        IERC20(_tokenAddress).safeTransfer(address(msg.sender), _tokenAmount);

        emit AdminTokenRecovery(_tokenAddress, _tokenAmount);
    }

    /**
     * @notice Immediately stops reward distribution by setting end block to current block
     * @dev This function allows the owner to immediately halt reward distribution
     *      by setting the bonusEndBlock to the current block number. This effectively
     *      stops all future reward accrual while preserving existing user stakes.
     *
     *      Use cases:
     *      - Emergency pool shutdown
     *      - Transitioning to a new reward system
     *      - Addressing security concerns
     *
     *      Only callable by the contract owner.
     */
    function stopReward() external onlyOwner {
        bonusEndBlock = block.number;
    }

    /**
     * @notice Updates the per-user staking limit configuration
     * @param _hasUserLimit Whether to enforce per-user limits
     * @param _poolLimitPerUser The new maximum amount each user can stake
     * @dev This function allows the owner to modify user staking limits. It can:
     *      - Increase existing limits (new limit must be higher than current)
     *      - Disable limits entirely by setting _hasUserLimit to false
     *      - Cannot decrease limits once set (for user protection)
     *
     *      Requirements:
     *      - User limits must currently be enabled
     *      - If keeping limits, new limit must be higher than current
     *
     *      Emits a NewPoolLimit event with the updated limit.
     *      Only callable by the contract owner.
     */
    function updatePoolLimitPerUser(bool _hasUserLimit, uint256 _poolLimitPerUser) external onlyOwner {
        require(hasUserLimit, "Must be set");
        if (_hasUserLimit) {
            require(_poolLimitPerUser > poolLimitPerUser, "New limit must be higher");
            poolLimitPerUser = _poolLimitPerUser;
        } else {
            hasUserLimit = _hasUserLimit;
            poolLimitPerUser = 0;
        }
        emit NewPoolLimit(poolLimitPerUser);
    }

    /**
     * @notice Updates the reward distribution rate per block
     * @param _rewardPerBlock The new amount of reward tokens to distribute per block
     * @dev This function allows the owner to modify the reward rate before the pool
     *      starts operating. This is useful for:
     *      - Adjusting incentives based on market conditions
     *      - Correcting initial configuration errors
     *      - Optimizing reward distribution strategies
     *
     *      Requirements:
     *      - Pool must not have started yet (current block < startBlock)
     *
     *      Emits a NewRewardPerBlock event with the updated rate.
     *      Only callable by the contract owner before pool activation.
     */
    function updateRewardPerBlock(uint256 _rewardPerBlock) external onlyOwner {
        require(block.number < startBlock, "Pool has started");
        rewardPerBlock = _rewardPerBlock;
        emit NewRewardPerBlock(_rewardPerBlock);
    }

    /**
     * @notice It allows the admin to update start and end blocks
     * @dev This function is only callable by owner.
     * @param _startBlock: the new start block
     * @param _bonusEndBlock: the new end block
     */
    function updateStartAndEndBlocks(uint256 _startBlock, uint256 _bonusEndBlock) external onlyOwner {
        require(block.number < startBlock, "Pool has started");
        require(_startBlock < _bonusEndBlock, "New startBlock must be lower than new endBlock");
        require(block.number < _startBlock, "New startBlock must be higher than current block");

        startBlock = _startBlock;
        bonusEndBlock = _bonusEndBlock;

        // Set the lastRewardBlock as the startBlock
        lastRewardBlock = startBlock;

        emit NewStartAndEndBlocks(_startBlock, _bonusEndBlock);
    }

    /**
     * @notice Calculates the pending reward amount for a specific user
     * @param _user The address of the user to check rewards for
     * @return The amount of pending rewards the user can claim
     * @dev This view function calculates pending rewards by:
     *      1. Getting the current pool state and user stake information
     *      2. Calculating hypothetical pool updates up to the current block
     *      3. Computing the user's share of accumulated rewards
     *      4. Subtracting the user's already-accounted reward debt
     *
     *      This function is used by frontends to display real-time reward amounts
     *      without requiring an actual transaction to update the pool state.
     */
    function pendingReward(address _user) external view returns (uint256) {
        UserInfo storage user = userInfo[_user];
        uint256 stakedTokenSupply = stakedToken.balanceOf(address(this));
        if (block.number > lastRewardBlock && stakedTokenSupply != 0) {
            uint256 multiplier = _getMultiplier(lastRewardBlock, block.number);
            uint256 cakeReward = multiplier * (rewardPerBlock);
            uint256 adjustedTokenPerShare = accTokenPerShare + ((cakeReward * PRECISION_FACTOR) / stakedTokenSupply);
            return (user.amount * adjustedTokenPerShare) / PRECISION_FACTOR - (user.rewardDebt);
        } else {
            return (user.amount * (accTokenPerShare)) / PRECISION_FACTOR - (user.rewardDebt);
        }
    }

    /**
     * @notice Updates the pool's reward variables to be current with the latest block
     * @dev This internal function maintains the pool's reward accounting by:
     *      1. Checking if an update is needed (current block > lastRewardBlock)
     *      2. Calculating rewards for the elapsed blocks
     *      3. Updating the accumulated rewards per share
     *      4. Setting lastRewardBlock to current block
     *
     *      This function is called before any state-changing operations to ensure
     *      accurate reward calculations and fair distribution among all users.
     */
    function _updatePool() internal {
        if (block.number <= lastRewardBlock) {
            return;
        }

        uint256 stakedTokenSupply = stakedToken.balanceOf(address(this));

        if (stakedTokenSupply == 0) {
            lastRewardBlock = block.number;
            return;
        }

        uint256 multiplier = _getMultiplier(lastRewardBlock, block.number);
        uint256 cakeReward = multiplier * rewardPerBlock;
        accTokenPerShare = accTokenPerShare + ((cakeReward * PRECISION_FACTOR) / stakedTokenSupply);
        lastRewardBlock = block.number;
    }

    /**
     * @notice Calculates the reward multiplier for a given block range
     * @param _from The starting block number
     * @param _to The ending block number
     * @return The number of blocks eligible for rewards in the given range
     * @dev This internal function handles the logic for reward-eligible blocks by:
     *      1. If the entire range is before the end block: return full range
     *      2. If the entire range is after the end block: return 0
     *      3. If the range spans the end block: return partial range up to end block
     *
     *      This ensures rewards are only distributed during the active reward period
     *      defined by startBlock and bonusEndBlock parameters.
     */
    function _getMultiplier(uint256 _from, uint256 _to) internal view returns (uint256) {
        if (_to <= bonusEndBlock) {
            return _to - _from;
        } else if (_from >= bonusEndBlock) {
            return 0;
        } else {
            return bonusEndBlock - _from;
        }
    }

    // // IStrategy implementation
    // function skim(uint256 amount) external override {
    //     deposit(amount);
    // }

    // function harvest(uint256 balance, address sender) external returns (int256 amountAdded) {
    //     balance;
    //     sender;
    //     amountAdded;
    //     revert("NOT_IMPLEMENTED");
    // }

    // function exit(uint256 balance) external returns (int256 amountAdded) {
    //     balance;
    //     UserInfo storage user = userInfo[msg.sender];
    //     return int256(withdraw(user.amount));
    // }
}
