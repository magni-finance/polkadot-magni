// SPDX-License-Identifier: UNLICENSED

pragma solidity ^0.8.0;

import "./MockERC20.sol";
import "../interfaces/IOracle.sol";

contract MockLST is MockERC20, IOracle {
    ERC20 public asset;

    uint256 public initialRate;
    uint256 public createdAt;
    uint256 public hourlyRate;
    uint256 public constant PRICE_PRECISION = 1e18;

    /// @notice Constructor to initialize the MockLST contract
    /// @param _name The name of the token
    /// @param _symbol The symbol of the token
    /// @param _asset The underlying asset
    /// @param _initialRate The initial exchange rate
    /// @param _hourlyRate The hourly rate of change
    /// @param _initialAssetBalance The initial asset balance to mint to the contract
    constructor(
        string memory _name,
        string memory _symbol,
        ERC20 _asset,
        uint256 _initialRate,
        uint256 _hourlyRate,
        uint256 _initialAssetBalance
    ) MockERC20(_name, _symbol, _asset.decimals()) {
        asset = _asset;
        initialRate = _initialRate;
        createdAt = block.timestamp;
        hourlyRate = _hourlyRate;

        // Mint initial asset balance to the contract
        MockERC20(payable(address(asset))).mint(address(this), _initialAssetBalance);
    }

    ////////////////////////////////////////////////////////////
    // Asset <> Share Accounting
    ////////////////////////////////////////////////////////////
    function deposit(uint256 _assets, address _receiver) external returns (uint256 shares) {
        shares = (_assets * PRICE_PRECISION) / shareToAssetsPrice();
        _mint(_receiver, shares);
        asset.transferFrom(msg.sender, address(this), _assets);
    }

    function redeem(uint256 _shares, address _receiver, address _owner) external returns (uint256 assets) {
        assets = (_shares * shareToAssetsPrice()) / PRICE_PRECISION;

        if (msg.sender != _owner) {
            uint256 allowed = allowance(_owner, msg.sender);
            require(allowed >= _shares, "MockLST: redeem amount exceeds allowance");
            _approve(_owner, msg.sender, allowed - _shares);
        }
        _burn(_owner, _shares);
        asset.transfer(_receiver, assets);
    }

    ////////////////////////////////////////////////////////////
    // Price Oracle - shareToAssetsPrice
    ////////////////////////////////////////////////////////////
    function shareToAssetsPrice() public view returns (uint256) {
        return initialRate + ((block.timestamp - createdAt) / (1 hours)) * hourlyRate;
    }

    // Update functions for testing purposes
    function setInitialRate(uint256 _initialRate) external {
        initialRate = _initialRate;
    }

    // Get the latest exchange rate
    /// @inheritdoc IOracle
    function get(bytes calldata) public view override returns (bool, uint256) {
        return (true, shareToAssetsPrice());
    }

    // Check the last exchange rate without any state changes
    /// @inheritdoc IOracle
    function peek(bytes calldata) public view override returns (bool, uint256) {
        return (true, shareToAssetsPrice());
    }

    // Check the current spot exchange rate without any state changes
    /// @inheritdoc IOracle
    function peekSpot(bytes calldata data) external view override returns (uint256 rate) {
        (, rate) = peek(data);
    }

    /// @inheritdoc IOracle
    function name(bytes calldata) public view override returns (string memory) {
        return name();
    }

    /// @inheritdoc IOracle
    function symbol(bytes calldata) public view override returns (string memory) {
        return symbol();
    }
}
