import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";
import { Permission__factory } from "../../../typechain-types";
import type { Permission } from "../../../typechain-types";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("Permission (learning/functionModifiers)", function () {
  async function deployPermissionFixture() {
    const [owner, other]: HardhatEthersSigner[] = await ethers.getSigners();
    const permission: Permission = await new Permission__factory(owner).deploy();
    return { permission, owner, other };
  }

  it("initial projectName is 'Platzi'", async function () {
    const { permission } = await loadFixture(deployPermissionFixture);
    expect(await permission.projectName()).to.equal("Platzi");
  });

  it("deployer is set as owner", async function () {
    const { permission, owner } = await loadFixture(deployPermissionFixture);
    expect(await permission.owner()).to.equal(owner.address);
  });

  it("owner can changeProjectName", async function () {
    const { permission, owner } = await loadFixture(deployPermissionFixture);
    await permission.connect(owner).changeProjectName("NewProject");
    expect(await permission.projectName()).to.equal("NewProject");
  });

  it("non-owner cannot changeProjectName — reverts with OwnableUnauthorizedAccount", async function () {
    const { permission, other } = await loadFixture(deployPermissionFixture);
    await expect(
      permission.connect(other).changeProjectName("Hacked")
    ).to.be.revertedWithCustomError(permission, "OwnableUnauthorizedAccount");
  });

  it("owner can rename multiple times", async function () {
    const { permission, owner } = await loadFixture(deployPermissionFixture);
    await permission.connect(owner).changeProjectName("Alpha");
    await permission.connect(owner).changeProjectName("Beta");
    expect(await permission.projectName()).to.equal("Beta");
  });
});
