import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";
import { CrowdFunding__factory } from "../../../typechain-types/factories/contracts/learning/project/CrowdFunding5.sol/CrowdFunding__factory";
import type { CrowdFunding } from "../../../typechain-types/contracts/learning/project/CrowdFunding5.sol/CrowdFunding";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

// CrowdFunding5.sol — single project stored in a struct (not an array)
describe("CrowdFunding (learning/project/CrowdFunding5.sol)", function () {
  async function deployFixture() {
    const [author, contributor, other]: HardhatEthersSigner[] = await ethers.getSigners();
    const cf: CrowdFunding = await new CrowdFunding__factory(author).deploy(
      "proj-5",
      "Fifth Project",
      "Project v5",
      ethers.parseEther("2")
    );
    return { cf, author, contributor, other };
  }

  describe("constructor", function () {
    it("stores project in struct with correct fields", async function () {
      const { cf, author } = await loadFixture(deployFixture);
      const p = await cf.project();
      expect(p.id).to.equal("proj-5");
      expect(p.name).to.equal("Fifth Project");
      expect(p.description).to.equal("Project v5");
      expect(p.author).to.equal(author.address);
      expect(p.state).to.equal(0n);
      expect(p.funds).to.equal(0n);
      expect(p.fundraisingGoal).to.equal(ethers.parseEther("2"));
    });
  });

  describe("fundProject", function () {
    it("transfers ETH to author", async function () {
      const { cf, author, contributor } = await loadFixture(deployFixture);
      const amount = ethers.parseEther("0.5");
      const before = await ethers.provider.getBalance(author.address);
      await cf.connect(contributor).fundProject({ value: amount });
      const after = await ethers.provider.getBalance(author.address);
      expect(after - before).to.equal(amount);
    });

    it("increases project.funds", async function () {
      const { cf, contributor } = await loadFixture(deployFixture);
      await cf.connect(contributor).fundProject({ value: ethers.parseEther("0.6") });
      const p = await cf.project();
      expect(p.funds).to.equal(ethers.parseEther("0.6"));
    });

    it("emits ProjectFunded", async function () {
      const { cf, contributor } = await loadFixture(deployFixture);
      const amount = ethers.parseEther("0.5");
      await expect(cf.connect(contributor).fundProject({ value: amount }))
        .to.emit(cf, "ProjectFunded")
        .withArgs("proj-5", amount);
    });

    it("reverts when project state is 1 (closed)", async function () {
      const { cf, author, contributor } = await loadFixture(deployFixture);
      await cf.connect(author).changeProjectState(1);
      await expect(
        cf.connect(contributor).fundProject({ value: ethers.parseEther("0.1") })
      ).to.be.revertedWith("The project can not receive funds");
    });

    it("reverts when value is 0", async function () {
      const { cf, contributor } = await loadFixture(deployFixture);
      await expect(
        cf.connect(contributor).fundProject({ value: 0 })
      ).to.be.revertedWith("Fund value must be greater than 0");
    });

    it("reverts when author funds own project", async function () {
      const { cf, author } = await loadFixture(deployFixture);
      await expect(
        cf.connect(author).fundProject({ value: ethers.parseEther("0.1") })
      ).to.be.revertedWith("As author you can not fund your own project");
    });
  });

  describe("changeProjectState", function () {
    it("author can close project and emits event", async function () {
      const { cf, author } = await loadFixture(deployFixture);
      await expect(cf.connect(author).changeProjectState(1))
        .to.emit(cf, "ProjectStateChanged")
        .withArgs("proj-5", 1n);
      const p = await cf.project();
      expect(p.state).to.equal(1n);
    });

    it("author can reopen project", async function () {
      const { cf, author } = await loadFixture(deployFixture);
      await cf.connect(author).changeProjectState(1);
      await cf.connect(author).changeProjectState(0);
      const p = await cf.project();
      expect(p.state).to.equal(0n);
    });

    it("reverts when new state equals current state", async function () {
      const { cf, author } = await loadFixture(deployFixture);
      await expect(
        cf.connect(author).changeProjectState(0)
      ).to.be.revertedWith("New state must be different");
    });

    it("reverts when non-author tries to change state", async function () {
      const { cf, contributor } = await loadFixture(deployFixture);
      await expect(
        cf.connect(contributor).changeProjectState(1)
      ).to.be.revertedWith("You need to be the project author");
    });
  });
});
