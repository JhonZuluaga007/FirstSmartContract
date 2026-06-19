import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";
import { CrowdFunding__factory } from "../../../typechain-types/factories/contracts/learning/project/CrowdFunding__factory";
import type { CrowdFunding } from "../../../typechain-types/contracts/learning/project/CrowdFunding";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

// CrowdFunding.sol — array-based, no OZ, require-string errors
describe("CrowdFunding (learning/project/CrowdFunding.sol)", function () {
  async function deployFixture() {
    const [owner, author, contributor, other]: HardhatEthersSigner[] =
      await ethers.getSigners();
    const cf: CrowdFunding = await new CrowdFunding__factory(owner).deploy();
    return { cf, owner, author, contributor, other };
  }

  async function deployWithProjectFixture() {
    const base = await deployFixture();
    await base.cf
      .connect(base.author)
      .createProject("proj-1", "My Project", "A test project", ethers.parseEther("1"));
    return base;
  }

  // ─── createProject ──────────────────────────────────────────────────────────

  describe("createProject", function () {
    it("stores project with correct fields", async function () {
      const { cf, author } = await loadFixture(deployFixture);
      await cf.connect(author).createProject("p1", "Name", "Desc", ethers.parseEther("1"));
      const p = await cf.projects(0);
      expect(p.id).to.equal("p1");
      expect(p.name).to.equal("Name");
      expect(p.description).to.equal("Desc");
      expect(p.author).to.equal(author.address);
      expect(p.funds).to.equal(0n);
      expect(p.fundraisingGoal).to.equal(ethers.parseEther("1"));
      expect(p.state).to.equal(0n); // Opened
    });

    it("emits ProjectCreated", async function () {
      const { cf, author } = await loadFixture(deployFixture);
      const goal = ethers.parseEther("2");
      await expect(cf.connect(author).createProject("p1", "Name", "Desc", goal))
        .to.emit(cf, "ProjectCreated")
        .withArgs("p1", "Name", "Desc", goal);
    });

    it("reverts with require message when goal is 0", async function () {
      const { cf, author } = await loadFixture(deployFixture);
      await expect(
        cf.connect(author).createProject("p1", "Name", "Desc", 0)
      ).to.be.revertedWith("fundraising goal must be greater than 0");
    });

    it("multiple projects can be created by different authors", async function () {
      const { cf, author, other } = await loadFixture(deployFixture);
      await cf.connect(author).createProject("p1", "N1", "D1", ethers.parseEther("1"));
      await cf.connect(other).createProject("p2", "N2", "D2", ethers.parseEther("2"));
      const p2 = await cf.projects(1);
      expect(p2.author).to.equal(other.address);
    });
  });

  // ─── fundProject ────────────────────────────────────────────────────────────

  describe("fundProject", function () {
    it("transfers ETH to project author", async function () {
      const { cf, author, contributor } = await loadFixture(deployWithProjectFixture);
      const amount = ethers.parseEther("0.5");
      const before = await ethers.provider.getBalance(author.address);
      await cf.connect(contributor).fundProject(0, { value: amount });
      const after = await ethers.provider.getBalance(author.address);
      expect(after - before).to.equal(amount);
    });

    it("updates project.funds", async function () {
      const { cf, contributor } = await loadFixture(deployWithProjectFixture);
      await cf.connect(contributor).fundProject(0, { value: ethers.parseEther("0.5") });
      const p = await cf.projects(0);
      expect(p.funds).to.equal(ethers.parseEther("0.5"));
    });

    it("records contribution in the mapping", async function () {
      const { cf, contributor } = await loadFixture(deployWithProjectFixture);
      const amount = ethers.parseEther("0.3");
      await cf.connect(contributor).fundProject(0, { value: amount });
      const [addr, val] = await cf.contributions("proj-1", 0);
      expect(addr).to.equal(contributor.address);
      expect(val).to.equal(amount);
    });

    it("emits ProjectFunded", async function () {
      const { cf, contributor } = await loadFixture(deployWithProjectFixture);
      const amount = ethers.parseEther("0.5");
      await expect(cf.connect(contributor).fundProject(0, { value: amount }))
        .to.emit(cf, "ProjectFunded")
        .withArgs("proj-1", amount);
    });

    it("reverts when author funds own project", async function () {
      const { cf, author } = await loadFixture(deployWithProjectFixture);
      await expect(
        cf.connect(author).fundProject(0, { value: ethers.parseEther("0.1") })
      ).to.be.revertedWith("As author you can not fund your own project");
    });

    it("reverts when project is Closed", async function () {
      const { cf, author, contributor } = await loadFixture(deployWithProjectFixture);
      await cf.connect(author).changeProjectState(1, 0);
      await expect(
        cf.connect(contributor).fundProject(0, { value: ethers.parseEther("0.1") })
      ).to.be.revertedWith("The project can not receive funds");
    });

    it("reverts when value is 0", async function () {
      const { cf, contributor } = await loadFixture(deployWithProjectFixture);
      await expect(
        cf.connect(contributor).fundProject(0, { value: 0 })
      ).to.be.revertedWith("Fund value must be greater than 0");
    });

    it("accumulates funds from multiple contributors", async function () {
      const { cf, contributor, other } = await loadFixture(deployWithProjectFixture);
      await cf.connect(contributor).fundProject(0, { value: ethers.parseEther("0.3") });
      await cf.connect(other).fundProject(0, { value: ethers.parseEther("0.7") });
      const p = await cf.projects(0);
      expect(p.funds).to.equal(ethers.parseEther("1.0"));
    });
  });

  // ─── changeProjectState ─────────────────────────────────────────────────────

  describe("changeProjectState", function () {
    it("author can close the project", async function () {
      const { cf, author } = await loadFixture(deployWithProjectFixture);
      await cf.connect(author).changeProjectState(1, 0);
      const p = await cf.projects(0);
      expect(p.state).to.equal(1n);
    });

    it("emits ProjectStateChanged", async function () {
      const { cf, author } = await loadFixture(deployWithProjectFixture);
      await expect(cf.connect(author).changeProjectState(1, 0))
        .to.emit(cf, "ProjectStateChanged")
        .withArgs("proj-1", 1n);
    });

    it("reverts when caller is not the author", async function () {
      const { cf, contributor } = await loadFixture(deployWithProjectFixture);
      await expect(
        cf.connect(contributor).changeProjectState(1, 0)
      ).to.be.revertedWith("You need to be the project author");
    });

    it("reverts when new state equals current state", async function () {
      const { cf, author } = await loadFixture(deployWithProjectFixture);
      await expect(
        cf.connect(author).changeProjectState(0, 0)
      ).to.be.revertedWith("New state must be different");
    });

    it("author can reopen a closed project", async function () {
      const { cf, author } = await loadFixture(deployWithProjectFixture);
      await cf.connect(author).changeProjectState(1, 0);
      await cf.connect(author).changeProjectState(0, 0);
      const p = await cf.projects(0);
      expect(p.state).to.equal(0n);
    });
  });
});
