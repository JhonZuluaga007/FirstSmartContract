import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";
import { CrowdFunding__factory } from "../../../typechain-types/factories/contracts/learning/project/CrowdFunding4.sol/CrowdFunding__factory";
import type { CrowdFunding } from "../../../typechain-types/contracts/learning/project/CrowdFunding4.sol/CrowdFunding";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

// CrowdFunding4.sol — uint256 state (0=open, 1=closed), adds value/state validation
describe("CrowdFunding (learning/project/CrowdFunding4.sol)", function () {
  async function deployFixture() {
    const [author, contributor, other]: HardhatEthersSigner[] = await ethers.getSigners();
    const cf: CrowdFunding = await new CrowdFunding__factory(author).deploy(
      "proj-4",
      "Fourth Project",
      "Project v4",
      ethers.parseEther("2")
    );
    return { cf, author, contributor, other };
  }

  describe("constructor", function () {
    it("sets all fields and state defaults to 0 (open)", async function () {
      const { cf, author } = await loadFixture(deployFixture);
      expect(await cf.id()).to.equal("proj-4");
      expect(await cf.name()).to.equal("Fourth Project");
      expect(await cf.fundraisingGoal()).to.equal(ethers.parseEther("2"));
      expect(await cf.author()).to.equal(author.address);
      expect(await cf.state()).to.equal(0n);
      expect(await cf.funds()).to.equal(0n);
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

    it("increases funds", async function () {
      const { cf, contributor } = await loadFixture(deployFixture);
      await cf.connect(contributor).fundProject({ value: ethers.parseEther("0.5") });
      expect(await cf.funds()).to.equal(ethers.parseEther("0.5"));
    });

    it("emits ProjectFunded", async function () {
      const { cf, contributor } = await loadFixture(deployFixture);
      const amount = ethers.parseEther("0.5");
      await expect(cf.connect(contributor).fundProject({ value: amount }))
        .to.emit(cf, "ProjectFunded")
        .withArgs("proj-4", amount);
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
    it("author can change state to 1 (closed) and emits event", async function () {
      const { cf, author } = await loadFixture(deployFixture);
      await expect(cf.connect(author).changeProjectState(1))
        .to.emit(cf, "ProjectStateChanged")
        .withArgs("proj-4", 1n);
      expect(await cf.state()).to.equal(1n);
    });

    it("author can reopen project (state → 0)", async function () {
      const { cf, author } = await loadFixture(deployFixture);
      await cf.connect(author).changeProjectState(1);
      await cf.connect(author).changeProjectState(0);
      expect(await cf.state()).to.equal(0n);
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
