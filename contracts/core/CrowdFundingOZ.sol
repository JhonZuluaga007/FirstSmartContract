// SPDX-License-Identifier: GPL-3.0
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {Address} from "@openzeppelin/contracts/utils/Address.sol";
import {ICrowdFunding} from "../interfaces/ICrowdFunding.sol";

/// @title CrowdFundingOZ
/// @notice Production-ready crowdfunding contract implementing ICrowdFunding.
/// @author JhonZuluaga007
///
/// @dev Security standards applied:
///   - Ownable:          contract-level access control (pause/unpause, transferOwnership)
///   - ReentrancyGuard:  nonReentrant on fundProject() prevents reentrancy attacks
///   - Pausable:         emergency stop blocks createProject() and fundProject()
///   - Address.sendValue: replaces transfer() — forwards all gas, safe for contract recipients
///   - CEI pattern:      state updated BEFORE external ETH transfer in fundProject()
contract CrowdFundingOZ is ICrowdFunding, Ownable, ReentrancyGuard, Pausable {
    using Address for address payable;

    // ─── Custom Errors ────────────────────────────────────────────────────────

    error GoalMustBeGreaterThanZero();
    error AuthorCannotFundOwnProject();
    error ProjectNotReceivingFunds();
    error FundValueMustBeGreaterThanZero();
    error CallerIsNotProjectAuthor();
    error StateAlreadyCurrent();

    // ─── Types ────────────────────────────────────────────────────────────────

    struct Project {
        string id;
        string name;
        string description;
        address payable author;
        FundraisingState state;
        uint256 funds;
        uint256 fundraisingGoal;
    }

    // ─── State ────────────────────────────────────────────────────────────────

    /// @notice All registered projects indexed by position
    Project[] public projects;

    /// @notice Contribution history indexed by project id
    mapping(string projectId => Contribution[] contributions) public contributions;

    // ─── Constructor ──────────────────────────────────────────────────────────

    /// @notice Sets the deployer as the initial contract owner
    constructor() Ownable(msg.sender) {}

    // ─── Admin ────────────────────────────────────────────────────────────────

    /// @notice Pause the contract — blocks createProject and fundProject
    function pause() external onlyOwner {
        _pause();
    }

    /// @notice Unpause the contract — restores normal operation
    function unpause() external onlyOwner {
        _unpause();
    }

    // ─── Core Functions ───────────────────────────────────────────────────────

    /// @notice Register a new crowdfunding project
    /// @param id              Off-chain unique identifier
    /// @param name            Human-readable project name
    /// @param description     Short project description
    /// @param fundraisingGoal Target amount in wei (must be > 0)
    function createProject(
        string calldata id,
        string calldata name,
        string calldata description,
        uint256 fundraisingGoal
    ) external whenNotPaused {
        if (fundraisingGoal == 0) revert GoalMustBeGreaterThanZero();
        projects.push(
            Project({
                id: id,
                name: name,
                description: description,
                author: payable(msg.sender),
                state: FundraisingState.Opened,
                funds: 0,
                fundraisingGoal: fundraisingGoal
            })
        );
        emit ProjectCreated(id, name, description, fundraisingGoal);
    }

    /// @notice Send ETH to fund a project
    /// @param projectIndex Index of the project in the projects array
    function fundProject(
        uint256 projectIndex
    ) external payable nonReentrant whenNotPaused {
        Project memory project = projects[projectIndex];

        // Checks
        if (project.author == msg.sender) revert AuthorCannotFundOwnProject();
        if (project.state == FundraisingState.Closed) revert ProjectNotReceivingFunds();
        if (msg.value == 0) revert FundValueMustBeGreaterThanZero();

        // Effects — update state before external interaction (CEI pattern)
        project.funds += msg.value;
        projects[projectIndex] = project;
        contributions[project.id].push(
            Contribution({contributor: msg.sender, value: msg.value})
        );

        emit ProjectFunded(project.id, msg.value);

        // Interactions — transfer ETH last
        project.author.sendValue(msg.value);
    }

    /// @notice Change the open/closed state of a project
    /// @param newState      The new FundraisingState to apply
    /// @param projectIndex  Index of the project in the projects array
    function changeProjectState(
        FundraisingState newState,
        uint256 projectIndex
    ) external {
        Project memory project = projects[projectIndex];
        if (project.author != msg.sender) revert CallerIsNotProjectAuthor();
        if (project.state == newState) revert StateAlreadyCurrent();
        project.state = newState;
        projects[projectIndex] = project;
        emit ProjectStateChanged(project.id, newState);
    }

    // ─── Views ────────────────────────────────────────────────────────────────

    /// @notice Returns the total number of registered projects
    /// @return count Total number of projects created so far
    function getProjectsCount() external view returns (uint256 count) {
        return projects.length;
    }

    /// @notice Returns all contributions recorded for a given project
    /// @param projectId Off-chain identifier of the project
    /// @return List of Contribution structs for the given project
    function getContributions(
        string calldata projectId
    ) external view returns (Contribution[] memory) {
        return contributions[projectId];
    }
}
