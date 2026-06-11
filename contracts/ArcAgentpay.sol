// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract ArcAgentpay {
    mapping(address => mapping(address => uint256)) public credit;
    mapping(address => uint256) public earned;
    struct Charge { address provider; address user; uint256 amount; string memo; uint256 at; }
    Charge[] public charges;
    event ToppedUp(address indexed provider, address indexed user, uint256 amount);
    event Charged(address indexed provider, address indexed user, uint256 amount, string memo);
    function topUp(address provider) external payable {
        require(msg.value > 0 && provider != address(0), "bad");
        credit[provider][msg.sender] += msg.value; emit ToppedUp(provider, msg.sender, msg.value);
    }
    function charge(address user, uint256 amount, string calldata memo) external {
        require(credit[msg.sender][user] >= amount && amount > 0, "insufficient");
        credit[msg.sender][user] -= amount; earned[msg.sender] += amount;
        charges.push(Charge(msg.sender, user, amount, memo, block.timestamp));
        (bool ok,) = payable(msg.sender).call{value: amount}(""); require(ok, "fail");
        emit Charged(msg.sender, user, amount, memo);
    }
    function withdrawCredit(address provider, uint256 amount) external {
        require(credit[provider][msg.sender] >= amount, "no");
        credit[provider][msg.sender] -= amount;
        (bool ok,) = payable(msg.sender).call{value: amount}(""); require(ok, "fail");
    }
    function balanceOf(address provider, address user) external view returns (uint256) { return credit[provider][user]; }
    function total() external view returns (uint256) { return charges.length; }
}
