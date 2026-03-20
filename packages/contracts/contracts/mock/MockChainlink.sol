// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.0;

// Chainlink mock contract for local test
contract MockChainlink {
    uint8 private decimals_;
    uint80 private roundId_;
    mapping(uint => int) private answers_;
    mapping(uint => uint) private updateTime_;

    bool public constant mocked = true;

    constructor(uint8 _decimals) {
        decimals_ = _decimals;
    }

    function decimals() external view returns (uint8) {
        return decimals_;
    }
    function roundId() external view returns (uint80) {
        return roundId_;
    }
    function answers(uint i) external view returns (int) {
        return answers_[i];
    }
    function updateTime(uint i) external view returns (uint) {
        return updateTime_[i];
    }

    function feed(int _answer, uint _updatedAt) external {
        ++roundId_;
        answers_[roundId_] = _answer;
        updateTime_[roundId_] = _updatedAt;
    }

    function latestRoundData()
        external
        view
        returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)
    {
        require(roundId_ > 0, "ChainlinkMock: no price");
        roundId = roundId_;
        return (roundId_, answers_[roundId], 0, updateTime_[roundId], roundId_);
    }
}
