// SPDX-License-Identifier: GPL-3.0

pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

// Antes: implementación manual de onlyOwner con address private owner
// Ahora: hereda Ownable de OpenZeppelin — incluye onlyOwner, transferOwnership, renounceOwnership
contract Permission is Ownable {
    string public projectName = "Platzi";

    constructor() Ownable(msg.sender) {}

    function changeProjectName(string memory _projectName) public onlyOwner {
        projectName = _projectName;
    }
}
