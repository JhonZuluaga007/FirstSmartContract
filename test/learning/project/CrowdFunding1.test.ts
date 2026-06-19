import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";
import { CrowdFunding__factory } from "../../../typechain-types/factories/contracts/learning/project/CrowdFunding1.sol/CrowdFunding__factory";
import type { CrowdFunding } from "../../../typechain-types/contracts/learning/project/CrowdFunding1.sol/CrowdFunding";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

// CrowdFunding1.sol — constructor-based, no modifiers, no access control
describe("CrowdFunding (learning/project/CrowdFunding1.sol)", function () {
  async function deployFixture() {
    const [author, contributor]: HardhatEthersSigner[] = await ethers.getSigners();
    const cf: CrowdFunding = await new CrowdFunding__factory(author).deploy(
      "proj-1",
      "First Project",
      "A basic project",
      ethers.parseEther("2")
    );
    return { cf, author, contributor };
  }

  describe("constructor", function () {
    it("sets id", async function () {
      const { cf } = await loadFixture(deployFixture);
      expect(await cf.id()).to.equal("proj-1");
    });

    it("sets name", async function () {
      const { cf } = await loadFixture(deployFixture);
      expect(await cf.name()).to.equal("First Project");
    });

    it("sets description", async function () {
      const { cf } = await loadFixture(deployFixture);
      expect(await cf.description()).to.equal("A basic project");
    });

    it("sets fundraisingGoal", async function () {
      const { cf } = await loadFixture(deployFixture);
      expect(await cf.fundraisingGoal()).to.equal(ethers.parseEther("2"));
    });

    it("sets author to deployer", async function () {
      const { cf, author } = await loadFixture(deployFixture);
      expect(await cf.author()).to.equal(author.address);
    });

    it("initializes state to 'Opened'", async function () {
      const { cf } = await loadFixture(deployFixture);
      expect(await cf.state()).to.equal("Opened");
    });

    it("initializes funds to 0", async function () {
      const { cf } = await loadFixture(deployFixture);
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

    it("accumulates funds from multiple calls", async function () {
      const { cf, contributor } = await loadFixture(deployFixture);
      await cf.connect(contributor).fundProject({ value: ethers.parseEther("0.3") });
      await cf.connect(contributor).fundProject({ value: ethers.parseEther("0.7") });
      expect(await cf.funds()).to.equal(ethers.parseEther("1.0"));
    });
  });

  describe("changeProjectState", function () {
    it("changes state to any string value", async function () {
      const { cf } = await loadFixture(deployFixture);
      await cf.changeProjectState("Closed");
      expect(await cf.state()).to.equal("Closed");
    });

    it("can be called by any account (no access control)", async function () {
      const { cf, contributor } = await loadFixture(deployFixture);
      await cf.connect(contributor).changeProjectState("Closed");
      expect(await cf.state()).to.equal("Closed");
    });
  });
});
