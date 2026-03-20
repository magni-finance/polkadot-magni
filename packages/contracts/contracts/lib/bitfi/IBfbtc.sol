// SPDX-License-Identifier: UNLICENSED
// Docs: https://bitfi-2.gitbook.io/bitfi/developer/bfbtc-overview/deployed-contracts
// BfBTC Impl Address: https://scan.coredao.org/address/0x623f2774d9f27b59bc6b954544487532ce79d9df#code
// BfBTC Proxy Address: https://scan.coredao.org/address/0xCdFb58c8C859Cb3F62ebe9Cf2767F9e036C7fb15#code

pragma solidity ^0.8.20;

interface IBfbtc {
    error AddressEmptyCode(address target);
    error CooldownPeriodNotPassed();
    error ERC1967InvalidImplementation(address implementation);
    error ERC1967NonPayable();
    error ERC20InsufficientAllowance(address spender, uint256 allowance, uint256 needed);
    error ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed);
    error ERC20InvalidApprover(address approver);
    error ERC20InvalidReceiver(address receiver);
    error ERC20InvalidSender(address sender);
    error ERC20InvalidSpender(address spender);
    error EnforcedPause();
    error ExpectedPause();
    error FailedCall();
    error InsufficientWithdrawAmount();
    error InvalidBTCAddressType();
    error InvalidData();
    error InvalidDelegate();
    error InvalidEndpointCall();
    error InvalidEpoch();
    error InvalidFeeReceiver();
    error InvalidInitialization();
    error InvalidLocalDecimals();
    error InvalidOptions(bytes options);
    error InvalidOraclePrice();
    error InvalidPercentageFee();
    error InvalidWithdrawalStatus();
    error LessThanMinAmount();
    error LzTokenUnavailable();
    error MinimumAmountNotMet();
    error NativeTxAlreadyUsed();
    error NoPeer(uint32 eid);
    error NotEnoughNative(uint256 msgValue);
    error NotInitializing();
    error NotMultiSig();
    error NotWithdrawalOwner();
    error OnlyEndpoint(address addr);
    error OnlyPeer(uint32 eid, bytes32 sender);
    error OnlySelf();
    error OwnableInvalidOwner(address owner);
    error OwnableUnauthorizedAccount(address account);
    error SafeERC20FailedOperation(address token);
    error SimulationResult(bytes result);
    error SlippageExceeded(uint256 amountLD, uint256 minAmountLD);
    error StalePriceData();
    error UUPSUnauthorizedCallContext();
    error UUPSUnsupportedProxiableUUID(bytes32 slot);
    error WithdrawalNotClaimable();
    error ZeroAddress();
    error ZeroMintAmount();
    error ZeroRatio();
    event Approval(address indexed owner, address indexed spender, uint256 value);
    event Claimed(uint256 indexed withdrawId, uint256 btcAmount);
    event Deposit(address indexed user, uint256 epoch, uint256 underlyingAmount, uint256 bfBtcAmount);
    event DepositNative(
        address indexed user,
        uint256 epoch,
        uint256 underlyingAmount,
        uint256 bfBtcAmount,
        bytes32 nativeTx
    );
    event EnforcedOptionSet(EnforcedOptionParam[] _enforcedOptions);
    event EpochUpdated(uint256 epochNumber, uint256 newRatio, uint256 newUnderlyingPrice);
    event FeeCollected(
        address indexed user,
        uint8 indexed feeType,
        uint256 id,
        uint256 amount,
        uint256 percentageFee,
        uint256 fixedFee
    );
    event FeeUpdated(uint8 indexed feeType, uint256 percentageFee, uint256 fixedFee);
    event FeeWhitelistUpdated(address indexed account, bool status);
    event Initialized(uint64 version);
    event MsgInspectorSet(address inspector);
    event OFTReceived(bytes32 indexed guid, uint32 srcEid, address indexed toAddress, uint256 amountReceivedLD);
    event OFTSent(
        bytes32 indexed guid,
        uint32 dstEid,
        address indexed fromAddress,
        uint256 amountSentLD,
        uint256 amountReceivedLD
    );
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event Paused(address account);
    event PeerSet(uint32 eid, bytes32 peer);
    event PreCrimeSet(address preCrimeAddress);
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Unpaused(address account);
    event Upgraded(address indexed implementation);
    event WithdrawNative(uint256 indexed withdrawId, uint256 settleEpoch, bytes32 nativeTx);
    event WithdrawRequest(address indexed user, uint256 epoch, uint256 withdrawId, uint256 bfBtcAmount);
    event WithdrawRequestNative(
        address indexed user,
        uint256 epoch,
        uint256 withdrawId,
        uint256 bfBtcAmount,
        uint8 btcAddressType,
        bytes32 btcAddress
    );
    event WithdrawalApproved(uint256 indexed withdrawId, uint256 settleEpoch);

    function SEND() external view returns (uint16);

    function SEND_AND_CALL() external view returns (uint16);

    function UPGRADE_INTERFACE_VERSION() external view returns (string memory);

    function allowInitializePath(Origin memory origin) external view returns (bool);

    function allowance(address owner, address spender) external view returns (uint256);

    function approvalRequired() external pure returns (bool);

    function approve(address spender, uint256 value) external returns (bool);

    function approveWithdraw(uint256 epoch, uint256[] memory withdrawIds) external;

    function balanceOf(address account) external view returns (uint256);

    function calculateFee(
        address user,
        uint256 amount,
        uint8 feeType
    ) external view returns (uint256 percentageFee, uint256 fixedFee);

    function claim(uint256[] memory withdrawIds) external;

    function claimable(uint256 id) external view returns (uint256);

    function combineOptions(
        uint32 _eid,
        uint16 _msgType,
        bytes memory _extraOptions
    ) external view returns (bytes memory);

    function cooldownEpoches() external view returns (uint256);

    function currentEpoch() external view returns (uint256);

    function currentRatio() external view returns (uint256);

    function decimalConversionRate() external view returns (uint256);

    function decimals() external pure returns (uint8);

    function deposit(uint256 amount, uint256 minAmount) external;

    function depositNative(address[] memory users, uint256[] memory amounts, bytes32[] memory nativeTxs) external;

    function endpoint() external view returns (address);

    function enforcedOptions(uint32 _eid, uint16 _msgType) external view returns (bytes memory);

    function feeConfigs(uint8) external view returns (uint128 percentageFee, uint128 fixedFee);

    function feeReceiver() external view returns (address);

    function feeWhitelist(address) external view returns (bool);

    function getLatestPrice(bool min) external view returns (uint256 price);

    function initialize(
        address _underlyingWallet,
        address _underlyingAsset,
        address _oracle,
        uint256 _stalePriceDelay,
        address _multisig,
        address _feeReceiver,
        uint256 _initialRatio
    ) external;

    function initializeV3(address _feeReceiver) external;

    function isComposeMsgSender(Origin memory, bytes memory, address _sender) external view returns (bool);

    function isPeer(uint32 _eid, bytes32 _peer) external view returns (bool);

    function lzReceive(
        Origin memory _origin,
        bytes32 _guid,
        bytes memory _message,
        address _executor,
        bytes memory _extraData
    ) external payable;

    function lzReceiveAndRevert(InboundPacket[] memory _packets) external payable;

    function lzReceiveSimulate(
        Origin memory _origin,
        bytes32 _guid,
        bytes memory _message,
        address _executor,
        bytes memory _extraData
    ) external payable;

    function minDepositTokenAmount() external view returns (uint256);

    function minWithdrawBfbtcAmount() external view returns (uint256);

    function msgInspector() external view returns (address);

    function multisig() external view returns (address);

    function name() external view returns (string memory);

    function nativeWithdraw(uint256 epoch, uint256[] memory withdrawIds, bytes32[] memory nativeTxs) external;

    function nextNonce(uint32, bytes32) external view returns (uint64 nonce);

    function oApp() external view returns (address);

    function oAppVersion() external pure returns (uint64 senderVersion, uint64 receiverVersion);

    function oftVersion() external pure returns (bytes4 interfaceId, uint64 version);

    function oracle() external view returns (address);

    function owner() external view returns (address);

    function paused() external view returns (bool);

    function peers(uint32 _eid) external view returns (bytes32);

    function preCrime() external view returns (address);

    function previewDeposit(uint256 amount) external view returns (uint256);

    function previewWithdraw(uint256 share, bool native) external view returns (uint256 underlyingAmount, uint256 fee);

    function proxiableUUID() external view returns (bytes32);

    function quoteOFT(
        SendParam memory _sendParam
    )
        external
        view
        returns (OFTLimit memory oftLimit, OFTFeeDetail[] memory oftFeeDetails, OFTReceipt memory oftReceipt);

    function quoteSend(
        SendParam memory _sendParam,
        bool _payInLzToken
    ) external view returns (MessagingFee memory msgFee);

    function ratio(uint256) external view returns (uint256);

    function renounceOwnership() external;

    function requestWithdraw(uint256 amount) external;

    function requestWithdrawNative(uint256 amount, uint8 btcAddressType, bytes32 btcAddress) external;

    function send(
        SendParam memory _sendParam,
        MessagingFee memory _fee,
        address _refundAddress
    ) external payable returns (MessagingReceipt memory msgReceipt, OFTReceipt memory oftReceipt);

    function setCooldownEpoches(uint256 _cooldownEpoches) external;

    function setDelegate(address _delegate) external;

    function setEnforcedOptions(EnforcedOptionParam[] memory _enforcedOptions) external;

    function setFee(uint8 feeType, uint256 percentageFee, uint256 fixedFee) external;

    function setFeeReceiver(address _feeReceiver) external;

    function setMinDepositTokenAmount(uint256 _amount) external;

    function setMinWithdrawTokenAmount(uint256 _amount) external;

    function setMsgInspector(address _msgInspector) external;

    function setMultisig(address _multisig) external;

    function setPause(bool _paused) external;

    function setPeer(uint32 _eid, bytes32 _peer) external;

    function setPreCrime(address _preCrime) external;

    function setStalePriceDelay(uint256 _stalePriceDelay) external;

    function setUnderlyingAsset(address _underlyingAsset, address _oracle) external;

    function setUnderlyingWallet(address _wallet) external;

    function sharedDecimals() external pure returns (uint8);

    function stalePriceDelay() external view returns (uint256);

    function symbol() external view returns (string memory);

    function token() external view returns (address);

    function totalSupply() external view returns (uint256);

    function transfer(address to, uint256 value) external returns (bool);

    function transferFrom(address from, address to, uint256 value) external returns (bool);

    function transferOwnership(address newOwner) external;

    function underlyingAsset() external view returns (address);

    function underlyingDecimals() external view returns (uint256);

    function underlyingPrice(uint256) external view returns (uint256);

    function underlyingWallet() external view returns (address);

    function updateEpoch(uint256 newRatio) external;

    function updateFeeWhitelist(address account, bool status) external;

    function upgradeToAndCall(address newImplementation, bytes memory data) external payable;

    function usedNativeTx(bytes32) external view returns (bool);

    function withdrawIdCounter() external view returns (uint256);

    function withdrawals(
        uint256
    )
        external
        view
        returns (
            address user,
            uint256 amount,
            bytes32 btcAddress,
            uint256 epoch,
            uint256 settleEpoch,
            bytes32 nativeTx,
            uint8 btcAddressType,
            uint8 status
        );
}

struct EnforcedOptionParam {
    uint32 eid;
    uint16 msgType;
    bytes options;
}

struct Origin {
    uint32 srcEid;
    bytes32 sender;
    uint64 nonce;
}

struct InboundPacket {
    Origin origin;
    uint32 dstEid;
    address receiver;
    bytes32 guid;
    uint256 value;
    address executor;
    bytes message;
    bytes extraData;
}

struct SendParam {
    uint32 dstEid;
    bytes32 to;
    uint256 amountLD;
    uint256 minAmountLD;
    bytes extraOptions;
    bytes composeMsg;
    bytes oftCmd;
}

struct OFTLimit {
    uint256 minAmountLD;
    uint256 maxAmountLD;
}

struct OFTFeeDetail {
    int256 feeAmountLD;
    string description;
}

struct OFTReceipt {
    uint256 amountSentLD;
    uint256 amountReceivedLD;
}

struct MessagingFee {
    uint256 nativeFee;
    uint256 lzTokenFee;
}

struct MessagingReceipt {
    bytes32 guid;
    uint64 nonce;
    MessagingFee fee;
}
