// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.23;

import {IERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Permit.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {StorageSlot} from "@openzeppelin/contracts/utils/StorageSlot.sol";

import {EIP712Upgradeable} from "@openzeppelin/contracts-upgradeable/utils/cryptography/EIP712Upgradeable.sol";

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

import {IUniswapV3Pool} from "@uniswap/v3-core/contracts/interfaces/IUniswapV3Pool.sol";
import {IUniswapV3SwapCallback} from "@uniswap/v3-core/contracts/interfaces/callback/IUniswapV3SwapCallback.sol";

import {IWETH} from "../interfaces/IWETH.sol";

import {AccountConstant} from "./AccountConstant.sol";
import {AccountStorage} from "./AccountStorage.sol";
import {IAccount} from "../interfaces/IAccount.sol";
import {IAccountFactory} from "../interfaces/IAccountFactory.sol";

import {ICallPolicy} from "../interfaces/ICallPolicy.sol";
import {ICauldron} from "../interfaces/ICauldron.sol";
import {IAdapter} from "../interfaces/ICauldron.sol";

import {AccountBase} from "./AccountBase.sol";

/// @dev we can inherit oz's upgradeable contracts for @openzeppelin/contracts-upgradeable@5
contract Account is IAccount, AccountStorage, AccountBase, AccountConstant, EIP712Upgradeable, IUniswapV3SwapCallback {
    using SafeERC20 for IERC20;

    constructor(address _weth) AccountBase(_weth) {
        _disableInitializers();
    }

    receive() external payable {
        if (msg.sender != weth) {
            IWETH(weth).deposit{value: msg.value}();
        }
    }

    function initialize(address __owner, IAccountFactory __factory) public virtual override initializer {
        require(__owner != address(0) || __factory != IAccountFactory(address(0)), "zero address");

        __EIP712_init("Account", "1");

        _factory = __factory;
        _owner = __owner;
    }

    //////////////////////////////////////////////////////////////////////////////////////////
    // ERC20#approve
    //////////////////////////////////////////////////////////////////////////////////////////

    function _approveToStrategy(IERC20 token, address strategy, uint256 allowance) internal {
        address[] memory cauldrons = _factory.registry().getCauldrons(strategy);
        require(cauldrons.length > 0, "Account: no cauldron");
        token.forceApprove(strategy, allowance);
    }

    function approveToStrategy(IERC20 token, address strategy, uint256 allowance) external nonReentrant onlyOwner {
        _approveToStrategy(token, strategy, allowance);
    }

    function approveToCauldron(
        IERC20 token,
        address cauldron,
        uint256 allowance
    ) external nonReentrant onlyOwner onlyCauldron(cauldron) {
        token.forceApprove(cauldron, allowance);
    }

    //////////////////////////////////////////////////////////////////////////////////////////
    // Execute
    //////////////////////////////////////////////////////////////////////////////////////////

    function _verifyCallResult(bool _success, bytes memory _returndata) internal pure returns (bytes memory) {
        if (!_success) {
            // Look for revert reason and bubble it up if present
            if (_returndata.length > 0) {
                // The easiest way to bubble the revert reason is using memory via assembly
                assembly ("memory-safe") {
                    let returndata_size := mload(_returndata)
                    revert(add(32, _returndata), returndata_size)
                }
            } else {
                revert("Unknown Reason");
            }
        } else {
            return _returndata;
        }
    }

    function _getSelector(bytes memory _data) internal pure returns (bytes4 selector) {
        if (_data.length < 4) revert InvalidLength();

        assembly {
            selector := mload(add(_data, 32))
        }
    }

    function _preExecute(
        address _target,
        bytes4 _selector,
        bool _calledByCauldron
    ) internal view returns (address[] memory cauldrons, ICallPolicy.AllowedTypes allowed) {
        (cauldrons, allowed) = _factory.registry().callPolicy().isAllowed(_target, _selector);

        if (!_calledByCauldron && allowed == ICallPolicy.AllowedTypes.NONE) {
            revert NotAllowedFunction(_selector);
        }
    }

    function _postExecute(address[] memory _cauldrons, ICallPolicy.AllowedTypes _allowed) internal view {
        address owner_ = _owner;

        if (_allowed == ICallPolicy.AllowedTypes.CHECK_SOLVENCY) {
            for (uint256 i = 0; i < _cauldrons.length; i++) {
                if (!ICauldron(_cauldrons[i]).isSolvent(owner_)) {
                    revert NotSolvent();
                }
            }
        }
    }

    function _execute(
        address _target,
        uint256 _value,
        bytes memory _data,
        bool _calledByCauldron
    ) internal returns (bytes memory returndata) {
        bytes4 selector = _getSelector(_data);

        (address[] memory cauldrons, ICallPolicy.AllowedTypes allowed) = _preExecute(
            _target,
            selector,
            _calledByCauldron
        );

        bool success;
        (success, returndata) = _target.call{value: _value}(_data);
        returndata = _verifyCallResult(success, returndata);

        bool callToCauldron = false;
        for (uint256 i = 0; i < cauldrons.length; i++) {
            if (cauldrons[i] == _target) {
                callToCauldron = true;
                break;
            }
        }

        // Skip solvency check if the call is to a cauldron or called by a cauldron
        if (!callToCauldron && !_calledByCauldron) _postExecute(cauldrons, allowed);
    }

    function _executeDelegateCall(
        address _target,
        bytes memory _data,
        bool _calledByCauldron
    ) internal returns (bytes memory returndata) {
        bytes4 selector = _getSelector(_data);

        (address[] memory cauldrons, ICallPolicy.AllowedTypes allowed) = _preExecute(_target, selector, false);

        bool success;
        (success, returndata) = _target.delegatecall(_data);
        returndata = _verifyCallResult(success, returndata);

        if (!_calledByCauldron) _postExecute(cauldrons, allowed);
    }

    /// @notice execute by owner
    function execute(
        address _target,
        uint256 _value,
        bytes calldata _data
    ) external payable nonReentrant onlyOwner returns (bytes memory) {
        return _execute(_target, _value, _data, false);
    }

    /// @notice permit ERC20 and execute
    function permitAndExecute(
        // permit params
        address _token,
        uint256 _amount,
        uint256 _deadline,
        uint8 _v,
        bytes32 _r,
        bytes32 _s,
        // execute params
        address _target,
        uint256 _value,
        bytes calldata _data
    ) external payable override nonReentrant onlyOwner returns (bytes memory) {
        IERC20Permit(_token).permit(msg.sender, address(this), _amount, _deadline, _v, _r, _s);
        return _execute(_target, _value, _data, false);
    }

    /// @notice execute by cauldron
    function executeByCauldron(
        address _target,
        uint256 _value,
        bytes calldata _data
    ) external payable override nonReentrant onlyCauldron(msg.sender) returns (bytes memory) {
        return _execute(_target, _value, _data, true);
    }

    //////////////////////////////////////////////////////////////////////////////////////////
    // Adapter execute
    //////////////////////////////////////////////////////////////////////////////////////////

    function _executeToAdapter(
        address _adapter,
        bytes memory _data
    ) internal onlyAdapter(_adapter) returns (bytes memory) {
        bool calledByCauldron = msg.sender == _factory.registry().adapterToCauldron(_adapter);
        return _executeDelegateCall(_adapter, _data, calledByCauldron);
    }

    function _deposit(
        address _adapter,
        address _collateral,
        uint256 _assets,
        address _recipient,
        bool _pull
    ) internal returns (uint256 shares) {
        bytes memory data = abi.encodeWithSelector(IAdapter.deposit.selector, _collateral, _assets, _recipient, _pull);
        bytes memory returndata = _executeToAdapter(_adapter, data);
        shares = abi.decode(returndata, (uint256));
    }

    function _redeem(
        address _adapter,
        address _collateral,
        uint256 _shares,
        address _recipient,
        address _owner
    ) internal returns (uint256 assets) {
        bytes memory data = abi.encodeWithSelector(IAdapter.redeem.selector, _collateral, _shares, _recipient, _owner);
        bytes memory returndata = _executeToAdapter(_adapter, data);
        assets = abi.decode(returndata, (uint256));
    }

    function deposit(
        address _adapter,
        address _collateral,
        uint256 _assets,
        address _recipient
    ) external onlyOwner nonReentrant returns (uint256 shares) {
        shares = _deposit(_adapter, _collateral, _assets, _recipient, true);
    }

    function redeem(
        address _adapter,
        address _collateral,
        uint256 _shares,
        address _recipient,
        address _owner
    ) external override onlyOwnerOrCauldron nonReentrant returns (uint256 assets) {
        assets = _redeem(_adapter, _collateral, _shares, _recipient, _owner);
    }

    //////////////////////////////////////////////////////////////////////////////////////////
    // Cauldron
    //////////////////////////////////////////////////////////////////////////////////////////
    function borrow(
        address _cauldron,
        uint256 _amount,
        address _recipient
    ) external onlyOwner nonReentrant returns (uint256 actualBorrowed) {
        bytes memory data = abi.encodeWithSelector(ICauldron.borrow.selector, _recipient, _amount);
        bytes memory returndata = _execute(_cauldron, 0, data, false);
        actualBorrowed = abi.decode(returndata, (uint256));
    }

    function repay(
        address _cauldron,
        uint256 _amount,
        address _recipient
    ) external onlyOwner nonReentrant returns (uint256 actualRepaid) {
        bytes memory data = abi.encodeWithSelector(ICauldron.repay.selector, _recipient, _amount);
        bytes memory returndata = _execute(_cauldron, 0, data, false);
        actualRepaid = abi.decode(returndata, (uint256));
    }

    //////////////////////////////////////////////////////////////////////////////////////////
    // Uniswap V3 Swap
    //////////////////////////////////////////////////////////////////////////////////////////

    ///
    struct UniswapV3FlashSwapCalldataParams {
        // The Uniswap V3 pool address (should be collateral/mToken pair)
        address pool;
        // swap direction (should be swap mToken for collateral)
        bool zeroForOne;
        // amount of collateral. (should be negative for exact output)
        int256 amountSpecified;
        // The price limit for the swap
        uint160 sqrtPriceLimitX96;
        // The cauldron address to mint mToken from
        address cauldron;
        // The collateral token address
        address collateral;
        // The adapter address to deposit collateral to
        address adapter;
        // The amount of mToken to mint from the cauldron
        uint256 mTokenAmount;
        // Whether to transfer any remaining mToken back to the owner.
        // If true, remaining mToken is sent to the owner.
        // If false, remaining mToken is swapped for collateral and is deposited again to reduce collateral ratio.
        bool transferRemainder;
    }

    /// @notice Execute a swap to exchange minted mToken directly through Uniswap V3 pool
    /// @dev This implements the strategy: 1) mint mToken from cauldron, 2) swap mToken for collateral via pool
    /// @param _params The parameters for the flash swap
    function uniswapV3FlashSwap(
        UniswapV3FlashSwapCalldataParams memory _params,
        uint256 _initialDepositAmount
    ) external onlyOwner nonReentrant returns (int256 amount0, int256 amount1) {
        // Validate parameters
        require(_params.pool != address(0), "Account: invalid pool");
        require(_params.cauldron != address(0), "Account: invalid cauldron");
        require(_params.mTokenAmount > 0, "Account: must mint non-zero amount");
        require(_params.amountSpecified < 0, "Account: not exactOutput");

        if (_initialDepositAmount > 0) {
            // Deposit initial collateral amount
            _deposit(_params.adapter, _params.collateral, _initialDepositAmount, address(this), true);
        }

        // Execute swap to exchange mToken for collateral (or vice versa)
        // The pool will call uniswapV3SwapCallback with the swap details
        (amount0, amount1) = IUniswapV3Pool(_params.pool).swap(
            address(this), // recipient
            _params.zeroForOne, // direction
            _params.amountSpecified, // amount
            _params.sqrtPriceLimitX96, // price limit
            abi.encode(_params)
        );

        IERC20 mToken = IERC20(
            _params.zeroForOne ? IUniswapV3Pool(_params.pool).token0() : IUniswapV3Pool(_params.pool).token1()
        );
        int256 mTokenAmountReceived = _params.zeroForOne ? amount0 : amount1;

        if (_params.transferRemainder) {
            // Refund any leftover mToken to the owner
            mToken.safeTransfer(_owner, _params.mTokenAmount - uint256(mTokenAmountReceived));
        } else {
            // Swap any remaining mToken for collateral and deposit again
            (int256 amount0new, int256 amount1new) = IUniswapV3Pool(_params.pool).swap(
                address(this), // recipient
                _params.zeroForOne, // direction
                int256(_params.mTokenAmount - uint256(mTokenAmountReceived)), // amount
                _params.sqrtPriceLimitX96, // price limit
                "" // no data, normal swap
            );

            amount0 += amount0new;
            amount1 += amount1new;

            _deposit(
                _params.adapter,
                _params.collateral,
                _params.zeroForOne ? uint256(-amount1new) : uint256(-amount0new),
                address(this),
                false
            );
        }

        return (amount0, amount1);
    }

    /// @notice Uniswap V3 swap callback - handles the token transfer for the swap
    /// @dev This function is called by the Uniswap V3 pool during a swap
    /// @param amount0Delta The amount of token0 that was sent (negative) or must be received (positive)
    /// @param amount1Delta The amount of token1 that was sent (negative) or must be received (positive)
    /// @param data Encoded data containing
    function uniswapV3SwapCallback(int256 amount0Delta, int256 amount1Delta, bytes calldata data) external override {
        require(_locked, "Account: not in swap");

        address token0 = IUniswapV3Pool(msg.sender).token0();
        address token1 = IUniswapV3Pool(msg.sender).token1();
        require(token0 != address(0) && token1 != address(0), "Account: invalid pool");

        // If data is non-empty, this is a flash swap initiated by uniswapV3FlashSwap
        if (data.length > 0) {
            // Decode the callback data for validation purposes
            UniswapV3FlashSwapCalldataParams memory params = abi.decode(data, (UniswapV3FlashSwapCalldataParams));

            // When zeroForOne is true: we swap token0 (mToken) for token1 (collateral)
            // - amount0Delta > 0: we need to pay mToken to the pool
            // - amount1Delta < 0: we receive collateral from the pool
            // When zeroForOne is false: we swap token1 (collateral) for token0 (mToken)
            // - amount0Delta < 0: we receive mToken from the pool
            // - amount1Delta > 0: we need to pay collateral to the pool
            uint256 mTokenAmountRequired = params.zeroForOne ? uint256(amount0Delta) : uint256(amount1Delta);
            require(mTokenAmountRequired > 0, "Account: invalid swap direction");
            require(params.mTokenAmount >= mTokenAmountRequired, "Account: insufficient mToken");

            // Validate that cauldron and mTokenAmount are non-zero to ensure data integrity
            require(params.cauldron != address(0) && params.mTokenAmount > 0, "Account: invalid callback data");

            _deposit(params.adapter, params.collateral, uint256(-params.amountSpecified), address(this), false);

            // STEP 1: Mint mToken tokens by calling the cauldron's borrow function
            bytes memory borrowCalldata = abi.encodeWithSignature(
                "borrow(address,uint256)",
                address(this), // Recipient of minted mToken
                params.mTokenAmount // Amount of mToken to mint
            );
            _execute(params.cauldron, 0, borrowCalldata, false);
        }

        // Determine which token we need to pay (positive delta means we owe that token)
        if (amount0Delta > 0) {
            // We need to pay token0 to the pool
            IERC20(token0).transfer(msg.sender, uint256(amount0Delta));
        }
        if (amount1Delta > 0) {
            // We need to pay token1 to the pool
            IERC20(token1).transfer(msg.sender, uint256(amount1Delta));
        }
    }

    //////////////////////////////////////////////////////////////////////////////////////////
    // Proxy
    //////////////////////////////////////////////////////////////////////////////////////////

    function upgrade(uint256 _version) public virtual override onlyOwner {
        require(_version > 0, "version: zero");

        address implementation = IAccountFactory(_factory).accountImplementation(_version);
        require(implementation != address(0), "implementation: zero address");

        StorageSlot.getUint256Slot(ACCOUNT_VERSION_SLOT).value = _version;
    }

    function beacon() public view virtual override returns (address) {
        return StorageSlot.getAddressSlot(BEACON_SLOT).value;
    }

    function version() public view virtual override returns (uint256) {
        return StorageSlot.getUint256Slot(ACCOUNT_VERSION_SLOT).value;
    }

    //////////////////////////////////////////////////////////////////////////////////////////
    // View functions
    //////////////////////////////////////////////////////////////////////////////////////////

    function owner() external view override returns (address) {
        return _owner;
    }

    function factory() external view override returns (IAccountFactory) {
        return _factory;
    }
}
