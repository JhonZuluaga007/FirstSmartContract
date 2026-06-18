# Apply OpenZeppelin Industry Standards to Smart Contracts

## Description

The current contracts implement security and access control patterns from scratch. These manual implementations are error-prone and diverge from what the Solidity ecosystem considers best practice. This issue tracks the work to adopt OpenZeppelin Contracts as the foundation for all security-critical logic in this project.

## Problem

The following issues exist in the current contracts:

1. **Reentrancy vulnerability in `CrowdFunding.sol`**
   `fundProject()` transfers ETH to the project author *before* updating `project.funds`. This violates the Checks-Effects-Interactions pattern and exposes the contract to reentrancy attacks.

2. **Obsolete `transfer()` usage**
   `author.transfer(msg.value)` has a hard 2300 gas stipend that causes transactions to revert when the recipient is a smart contract with a non-trivial `receive()` function.

3. **Manual `onlyOwner` in `Permission.sol`**
   The contract stores `address private owner` and checks it manually. This lacks `transferOwnership`, `renounceOwnership`, and is not compatible with any standard tooling that relies on the `Ownable` interface.

4. **No emergency stop mechanism**
   There is no way to pause the contract if a vulnerability or exploit is detected in production.

5. **Outdated dependencies**
   - `hardhat@2.11.1` does not fully support Solidity `0.8.20`
   - `@nomicfoundation/hardhat-toolbox@1.0.2` bundles ethers v5 (EOL)

## Proposed Solution

- Install `@openzeppelin/contracts@^5.6.1`
- Create `CrowdFundingOZ.sol` inheriting `Ownable`, `ReentrancyGuard`, and `Pausable`
- Replace `author.transfer()` with `Address.sendValue()` from OZ
- Enforce the CEI pattern in `fundProject()`
- Refactor `Permission.sol` to inherit `Ownable` directly
- Upgrade `hardhat` to `^2.28.6` and `hardhat-toolbox` to `^3.0.0` (ethers v6)
- Upgrade Solidity to `0.8.20`
- Add a full test suite covering all new behavior

## Acceptance Criteria

- [ ] `@openzeppelin/contracts` is listed as a dependency in `package.json`
- [ ] `CrowdFundingOZ.sol` compiles without errors using Solidity `0.8.20`
- [ ] `fundProject()` applies `nonReentrant` and follows CEI order
- [ ] `fundProject()` and `createProject()` are blocked when the contract is paused
- [ ] Only the contract owner can call `pause()` and `unpause()`
- [ ] Only the project author can call `changeProjectState()`
- [ ] `Permission.sol` inherits `Ownable` from OpenZeppelin
- [ ] All tests pass: `npx hardhat test`
- [ ] `hardhat` and `hardhat-toolbox` are on their latest stable `2.x` / `3.x` versions respectively
- [ ] Original `CrowdFunding1–6.sol` contracts remain unchanged

## Labels

`enhancement` · `security` · `dependencies` · `smart-contracts`
