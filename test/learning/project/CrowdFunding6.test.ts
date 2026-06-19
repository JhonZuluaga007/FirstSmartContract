import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";
import { CrowdFunding__factory } from "../../../typechain-types/factories/contracts/learning/project/CrowdFunding6.sol/CrowdFunding__factory";
import type { CrowdFunding } from "../../../typechain-types/contracts/learning/project/CrowdFunding6.sol/CrowdFunding";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

// CrowdFunding6.sol — single project struct with FundraisingState enum (Opened/Closed)
describe("CrowdFunding (learning/project/CrowdFunding6.sol)", function () {
  async function deployFixture() {
    const [author, contributor, other]: HardhatEthersSigner[] = await ethers.getSigners();
    const cf: CrowdFunding = await new CrowdFunding__factory(author).deploy(
      "proj-6",
      "Sixth Project",
      "Project v6",
      ethers.parseEther("3")
    );
    return { cf, author, contributor, other };
  }

  describe("constructor", function () {
    it("initializes project with FundraisingState.Opened (0)", async function () {
      const { cf, author } = await loadFixture(deployFixture);
      const p = await cf.project();
      expect(p.id).to.equal("proj-6");
      expect(p.name).to.equal("Sixth Project");
      expect(p.description).to.equal("Project v6");
      expect(p.author).to.equal(author.address);
      expect(p.state).to.equal(0n); // Opened
      expect(p.funds).to.equal(0n);
      expect(p.fundraisingGoal).to.equal(ethers.parseEther("3"));
    });
  });

  describe("fundProject", function () {
    it("transfers ETH to author", async function () {
      const { cf, author, contributor } = await loadFixture(deployFixture);
      const amount = ethers.parseEther("1");
      const before = await ethers.provider.getBalance(author.address);
      await cf.connect(contributor).fundProject({ value: amount });
      const after = await ethers.provider.getBalance(author.address);
      expect(after - before).to.equal(amount);
    });

    it("increases project.funds", async function () {
      const { cf, contributor } = await loadFixture(deployFixture);
      await cf.connect(contributor).fundProject({ value: ethers.parseEther("1") });
      const p = await cf.project();
      expect(p.funds).to.equal(ethers.parseEther("1"));
    });

    it("emits ProjectFunded", async function () {
      const { cf, contributor } = await loadFixture(deployFixture);
      const amount = ethers.parseEther("0.5");
      await expect(cf.connect(contributor).fundProject({ value: amount }))
        .to.emit(cf, "ProjectFunded")
        .withArgs("proj-6", amount);
    });

    it("reverts when state is Closed (1)", async function () {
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

    it("can fund again after reopening", async function () {
      const { cf, author, contributor } = await loadFixture(deployFixture);
      await cf.connect(author).changeProjectState(1);
      await cf.connect(author).changeProjectState(0);
      await cf.connect(contributor).fundProject({ value: ethers.parseEther("0.5") });
      const p = await cf.project();
      expect(p.funds).to.equal(ethers.parseEther("0.5"));
    });
  });

  describe("changeProjectState", function () {
    it("author can close project and emits ProjectStateChanged", async function () {
      const { cf, author } = await loadFixture(deployFixture);
      await expect(cf.connect(author).changeProjectState(1))
        .to.emit(cf, "ProjectStateChanged")
        .withArgs("proj-6", 1n);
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
