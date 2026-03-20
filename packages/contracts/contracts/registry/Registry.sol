// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.23;

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

import {IRegistry} from "../interfaces/IRegistry.sol";
import {IAccountFactory} from "../interfaces/IAccountFactory.sol";
import {ICallPolicy} from "../interfaces/ICallPolicy.sol";
import {ICauldron} from "../interfaces/ICauldron.sol";
import {IMagniToken} from "../interfaces/IMagniToken.sol";

contract Registry is IRegistry, Initializable, OwnableUpgradeable {
    // contracts
    IAccountFactory public override accountFactory;
    ICallPolicy public override callPolicy;

    mapping(address => bool) public override isCauldron;
    mapping(address => bool) public override isAdapter;
    mapping(address => address) public override adapterToCauldron;

    // linked list of cauldrons by strategy
    // strategy => cauldron => next cauldron
    mapping(address => mapping(address => address)) public strategyToCauldrons;
    mapping(address => uint256) public strategyToCauldronsCount;

    address internal constant SENTINEL = address(0x1);

    modifier onlyCauldron() {
        require(isCauldron[msg.sender], "Registry: not cauldron");
        _;
    }

    constructor() {
        _disableInitializers();
    }

    function initialize(address _owner, IAccountFactory _accountFactory, ICallPolicy _callPolicy) external initializer {
        accountFactory = _accountFactory;
        callPolicy = _callPolicy;
        __Ownable_init(_owner);
    }

    function updateCauldron(address cauldron, bool value) external onlyOwner {
        bool prev = isCauldron[cauldron];

        if (prev == value) return;

        isCauldron[cauldron] = value;

        address adapter = address(ICauldron(cauldron).adapter());
        address strategy = address(ICauldron(cauldron).strategy());
        bool isSimpleCauldron = address(ICauldron(cauldron).collateral()) == strategy;

        require(adapter != address(0) && strategy != address(0), "Registry: zero address");

        if (value) _addCauldron(cauldron, strategy, adapter, isSimpleCauldron);
        else _removeCauldron(cauldron, strategy, adapter);

        emit CauldronUpdated(cauldron, value);
    }

    function _addCauldron(address cauldron, address strategy, address adapter, bool isSimpleCauldron) internal {
        require(
            cauldron != SENTINEL && cauldron != address(0) && cauldron != address(this),
            "Registry: invalid cauldron"
        );

        require(!isAdapter[adapter], "Registry: invalid adapter");

        require(strategyToCauldrons[strategy][cauldron] == address(0), "Registry: duplicate");
        require(
            !isSimpleCauldron || getCauldrons(strategy).length == 0,
            "Registry: simple cauldron already exists for strategy"
        );

        strategyToCauldrons[strategy][cauldron] = SENTINEL;
        strategyToCauldrons[strategy][SENTINEL] = cauldron;

        isAdapter[adapter] = true;
        adapterToCauldron[adapter] = cauldron;

        strategyToCauldronsCount[strategy]++;
    }

    function _removeCauldron(address cauldron, address strategy, address adapter) internal {
        require(cauldron != address(0) && cauldron != SENTINEL, "Registry: invalid address");

        require(isAdapter[adapter], "Registry: invalid adapter");

        address prev = SENTINEL;
        address current = strategyToCauldrons[strategy][SENTINEL];

        while (current != SENTINEL) {
            if (current == cauldron) {
                strategyToCauldrons[strategy][prev] = strategyToCauldrons[strategy][current];
                delete strategyToCauldrons[strategy][current];
                return;
            }

            prev = current;
            current = strategyToCauldrons[strategy][current];
        }

        strategyToCauldronsCount[strategy]--;
        isAdapter[adapter] = false;

        adapterToCauldron[adapter] = address(0);
    }

    function updateAdapter(address oldAdapter, address newAdapter) external override onlyCauldron {
        require(isAdapter[oldAdapter] && !isAdapter[newAdapter], "Registry: invalid adapter");

        isAdapter[oldAdapter] = false;
        isAdapter[newAdapter] = true;

        adapterToCauldron[newAdapter] = adapterToCauldron[oldAdapter];
        adapterToCauldron[oldAdapter] = address(0);
    }

    /// @inheritdoc IRegistry
    function getCauldrons(address target) public view override returns (address[] memory cauldrons) {
        // In case of adapter, replace it with cauldron's strategy
        if (isAdapter[target]) {
            address cauldron = adapterToCauldron[target];
            address strategy = address(ICauldron(cauldron).strategy());
            target = strategy;
        }

        // return all cauldrons for a strategy
        uint256 len = strategyToCauldronsCount[target];

        if (len == 0) return new address[](0);

        cauldrons = new address[](len);

        address current = strategyToCauldrons[target][SENTINEL];
        uint256 index = 0;

        while (current != SENTINEL && index < len) {
            cauldrons[index] = current;
            current = strategyToCauldrons[target][current];
            index++;
        }
    }
}
