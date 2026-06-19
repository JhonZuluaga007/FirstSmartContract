import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";
import { CrowdFunding__factory } from "../../../typechain-types/factories/contracts/learning/project/CrowdFunding3.sol/CrowdFunding__factory";
import type { CrowdFunding } from "../../../typechain-types/contracts/learning/project/CrowdFunding3.sol/CrowdFunding";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

// CrowdFunding3.sol — identical to CrowdFunding2 (same logic, different artifact)
describe("CrowdFunding (learning/project/CrowdFunding3.sol)", function () {
  async function deployFixture() {
    const [author, contributor, other]: HardhatEthersSigner[] = await ethers.getSigners();
    const cf: CrowdFunding = await new CrowdFunding__factory(author).deploy(
      "proj-3",
      "Third Project",
      "Project v3",
      ethers.parseEther("1")
    );
    return { cf, author, contributor, other };
  }

  describe("constructor", function () {
    it("sets all fields correctly", async function () {
      const { cf, author } = await loadFixture(deployFixture);
      expect(await cf.id()).to.equal("proj-3");
      expect(await cf.name()).to.equal("Third Project");
      expect(await cf.description()).to.equal("Project v3");
      expect(await cf.fundraisingGoal()).to.equal(ethers.parseEther("1"));
      expect(await cf.author()).to.equal(author.address);
      expect(await cf.state()).to.equal("Opened");
      expect(await cf.funds()).to.equal(0n);
    });
  });

  describe("fundProject", function () {
    it("transfers ETH to author and emits ProjectFunded", async function () {
      const { cf, author, contributor } = await loadFixture(deployFixture);
      const amount = ethers.parseEther("0.5");
      const before = await ethers.provider.getBalance(author.address);
      await expect(cf.connect(contributor).fundProject({ value: amount }))
        .to.emit(cf, "ProjectFunded")
        .withArgs("proj-3", amount);
      const after = await ethers.provider.getBalance(author.address);
      expect(after - before).to.equal(amount);
    });

    it("increases funds", async function () {
      const { cf, contributor } = await loadFixture(deployFixture);
      await cf.connect(contributor).fundProject({ value: ethers.parseEther("0.4") });
      expect(await cf.funds()).to.equal(ethers.parseEther("0.4"));
    });

    it("reverts when author funds own project", async function () {
      const { cf, author } = await loadFixture(deployFixture);
      await expect(
        cf.connect(author).fundProject({ value: ethers.parseEther("0.1") })
      ).to.be.revertedWith("As author you can not fund your own project");
    });
  });

  describe("changeProjectState", function () {
    it("author can change state and emits ProjectStateChanged", async function () {
      const { cf, author } = await loadFixture(deployFixture);
      await expect(cf.connect(author).changeProjectState("Closed"))
        .to.emit(cf, "ProjectStateChanged")
        .withArgs("proj-3", "Closed");
      expect(await cf.state()).to.equal("Closed");
    });

    it("reverts when non-author tries to change state", async function () {
      const { cf, contributor } = await loadFixture(deployFixture);
      await expect(
        cf.connect(contributor).changeProjectState("Closed")
      ).to.be.revertedWith("You need to be the project author");
    });
  });
});
