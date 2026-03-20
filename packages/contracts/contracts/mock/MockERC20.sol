// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.23;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";

import {IWETH} from "../interfaces/IWETH.sol";

contract MockERC20 is ERC20, ERC20Permit {
    uint8 private immutable __decimals;

    constructor(string memory _name, string memory _symbol, uint8 _decimals) ERC20(_name, _symbol) ERC20Permit(_name) {
        __decimals = _decimals;
    }

    function version() external pure returns (string memory) {
        return "1";
    }

    function mint(address account, uint256 amount) external {
        _mint(account, amount);
    }

    function mintMany(address[] calldata accounts, uint256 amount) external {
        for (uint256 i = 0; i < accounts.length; i++) {
            _mint(accounts[i], amount);
        }
    }

    function decimals() public view virtual override(ERC20) returns (uint8) {
        return __decimals;
    }

    function approve(address spender, uint256 amount) public virtual override(ERC20) returns (bool) {
        if (spender == address(0)) return true;

        _approve(_msgSender(), spender, amount);
        return true;
    }

    ////////////////////////////////////////////////////
    // WETH functions
    ////////////////////////////////////////////////////

    function _isWETH() internal view returns (bool) {
        return
            keccak256(abi.encodePacked(name())) == keccak256(abi.encodePacked("Mocked WETH")) ||
            keccak256(abi.encodePacked(name())) == keccak256(abi.encodePacked("Mocked WCORE")) ||
            keccak256(abi.encodePacked(name())) == keccak256(abi.encodePacked("Mocked WKLAY")) ||
            keccak256(abi.encodePacked(name())) == keccak256(abi.encodePacked("Mocked WKAIA"));
    }

    modifier onlyWETH() {
        require(_isWETH(), "MockERC20: not WETH");
        _;
    }

    receive() external payable onlyWETH {
        deposit();
    }

    function deposit() public payable onlyWETH {
        _mint(msg.sender, msg.value);
    }

    function withdraw(uint256 amount) external onlyWETH {
        _burn(msg.sender, amount);
        payable(msg.sender).transfer(amount);
    }
}
