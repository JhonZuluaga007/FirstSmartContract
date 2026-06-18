// SPDX-License-Identifier: GPL-3.0

pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/Address.sol";

/**
 * CrowdFunding con estándares de industria usando OpenZeppelin:
 *
 * - Ownable:         control de acceso (pause/unpause) solo para el dueño del contrato
 * - ReentrancyGuard: protección contra ataques de reentrancy en fundProject()
 * - Pausable:        emergency stop — pausar operaciones ante un incidente
 * - Address.sendValue: transferencias ETH seguras (reemplaza transfer() con gas limitado)
 *
 * Patrón CEI aplicado en fundProject():
 *   1. Checks   — validaciones
 *   2. Effects  — actualizar estado ANTES de transferir
 *   3. Interactions — transferir ETH al final
 */
contract CrowdFundingOZ is Ownable, ReentrancyGuard, Pausable {
    using Address for address payable;

    enum FundraisingState {
        Opened,
        Closed
    }

    struct Contribution {
        address contributor;
        uint256 value;
    }

    struct Project {
        string id;
        string name;
        string description;
        address payable author;
        FundraisingState state;
        uint256 funds;
        uint256 fundraisingGoal;
    }

    Project[] public projects;
    mapping(string => Contribution[]) public contributions;

    event ProjectCreated(
        string projectId,
        string name,
        string description,
        uint256 fundraisingGoal
    );

    event ProjectFunded(string projectId, uint256 value);

    event ProjectStateChanged(string id, FundraisingState state);

    modifier isAuthor(uint256 projectIndex) {
        require(
            projects[projectIndex].author == msg.sender,
            "You need to be the project author"
        );
        _;
    }

    modifier isNotAuthor(uint256 projectIndex) {
        require(
            projects[projectIndex].author != msg.sender,
            "As author you can not fund your own project"
        );
        _;
    }

    constructor() Ownable(msg.sender) {}

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    function createProject(
        string calldata id,
        string calldata name,
        string calldata description,
        uint256 fundraisingGoal
    ) public whenNotPaused {
        require(fundraisingGoal > 0, "Fundraising goal must be greater than 0");
        Project memory project = Project(
            id,
            name,
            description,
            payable(msg.sender),
            FundraisingState.Opened,
            0,
            fundraisingGoal
        );
        projects.push(project);
        emit ProjectCreated(id, name, description, fundraisingGoal);
    }

    function fundProject(uint256 projectIndex)
        public
        payable
        isNotAuthor(projectIndex)
        nonReentrant
        whenNotPaused
    {
        Project memory project = projects[projectIndex];

        // Checks
        require(
            project.state != FundraisingState.Closed,
            "The project can not receive funds"
        );
        require(msg.value > 0, "Fund value must be greater than 0");

        // Effects — actualizar estado antes de interactuar con externos
        project.funds += msg.value;
        projects[projectIndex] = project;
        contributions[project.id].push(Contribution(msg.sender, msg.value));

        emit ProjectFunded(project.id, msg.value);

        // Interactions — transferir ETH al final (Address.sendValue es más seguro que transfer)
        project.author.sendValue(msg.value);
    }

    function changeProjectState(FundraisingState newState, uint256 projectIndex)
        public
        isAuthor(projectIndex)
    {
        Project memory project = projects[projectIndex];
        require(project.state != newState, "New state must be different");
        project.state = newState;
        projects[projectIndex] = project;
        emit ProjectStateChanged(project.id, newState);
    }

    function getProjectsCount() public view returns (uint256) {
        return projects.length;
    }

    function getContributions(string calldata projectId)
        public
        view
        returns (Contribution[] memory)
    {
        return contributions[projectId];
    }
}
