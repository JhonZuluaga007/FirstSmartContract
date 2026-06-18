// SPDX-License-Identifier: GPL-3.0
pragma solidity ^0.8.20;

/// @title ICrowdFunding
/// @notice Public interface for the CrowdFunding protocol
/// @author JhonZuluaga007
interface ICrowdFunding {
    // ─── Types ────────────────────────────────────────────────────────────────

    enum FundraisingState {
        Opened,
        Closed
    }

    struct Contribution {
        address contributor;
        uint256 value;
    }

    // ─── Events ───────────────────────────────────────────────────────────────

    /// @notice Emitted when a new project is registered
    /// @param projectId  Off-chain identifier for the project
    /// @param name       Human-readable project name
    /// @param description Short description of the project
    /// @param fundraisingGoal Amount in wei the project aims to raise
    event ProjectCreated(
        string indexed projectId,
        string name,
        string description,
        uint256 indexed fundraisingGoal
    );

    /// @notice Emitted every time a contributor sends ETH to a project
    /// @param projectId Off-chain identifier for the funded project
    /// @param value     Amount in wei sent by the contributor
    event ProjectFunded(string indexed projectId, uint256 indexed value);

    /// @notice Emitted when the author changes the project state
    /// @param id    Off-chain identifier for the project
    /// @param state New fundraising state
    event ProjectStateChanged(string indexed id, FundraisingState state);

    // ─── Functions ────────────────────────────────────────────────────────────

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
    ) external;

    /// @notice Send ETH to fund a project
    /// @param projectIndex Index of the project in the projects array
    function fundProject(uint256 projectIndex) external payable;

    /// @notice Change the open/closed state of a project
    /// @param newState      The new FundraisingState to apply
    /// @param projectIndex  Index of the project in the projects array
    function changeProjectState(
        FundraisingState newState,
        uint256 projectIndex
    ) external;

    /// @notice Returns the total number of registered projects
    /// @return count Total number of projects created so far
    function getProjectsCount() external view returns (uint256 count);

    /// @notice Returns all contributions recorded for a given project
    /// @param projectId Off-chain identifier of the project
    /// @return List of Contribution structs for the given project
    function getContributions(
        string calldata projectId
    ) external view returns (Contribution[] memory);
}
