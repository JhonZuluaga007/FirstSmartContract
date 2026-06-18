const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CrowdFundingOZ", function () {
  async function deployCrowdFundingFixture() {
    const [owner, author, contributor, other] = await ethers.getSigners();
    const CrowdFundingOZ = await ethers.getContractFactory("CrowdFundingOZ");
    const crowdFunding = await CrowdFundingOZ.deploy();
    return { crowdFunding, owner, author, contributor, other };
  }

  async function deployWithProjectFixture() {
    const { crowdFunding, owner, author, contributor, other } =
      await deployCrowdFundingFixture();
    await crowdFunding
      .connect(author)
      .createProject("proj-1", "My Project", "A test project", ethers.parseEther("1"));
    return { crowdFunding, owner, author, contributor, other };
  }

  // ─── Deploy ───────────────────────────────────────────────────────────────

  describe("Deploy", function () {
    it("sets deployer as owner", async function () {
      const { crowdFunding, owner } = await loadFixture(deployCrowdFundingFixture);
      expect(await crowdFunding.owner()).to.equal(owner.address);
    });

    it("starts unpaused", async function () {
      const { crowdFunding } = await loadFixture(deployCrowdFundingFixture);
      expect(await crowdFunding.paused()).to.equal(false);
    });
  });

  // ─── createProject ────────────────────────────────────────────────────────

  describe("createProject", function () {
    it("creates a project and emits ProjectCreated", async function () {
      const { crowdFunding, author } = await loadFixture(deployCrowdFundingFixture);
      const goal = ethers.parseEther("1");
      await expect(
        crowdFunding
          .connect(author)
          .createProject("proj-1", "My Project", "Description", goal)
      )
        .to.emit(crowdFunding, "ProjectCreated")
        .withArgs("proj-1", "My Project", "Description", goal);

      expect(await crowdFunding.getProjectsCount()).to.equal(1n);
    });

    it("reverts with GoalMustBeGreaterThanZero if goal is 0", async function () {
      const { crowdFunding, author } = await loadFixture(deployCrowdFundingFixture);
      await expect(
        crowdFunding.connect(author).createProject("p", "n", "d", 0)
      ).to.be.revertedWithCustomError(crowdFunding, "GoalMustBeGreaterThanZero");
    });

    it("reverts with EnforcedPause when contract is paused", async function () {
      const { crowdFunding, owner, author } = await loadFixture(deployCrowdFundingFixture);
      await crowdFunding.connect(owner).pause();
      await expect(
        crowdFunding
          .connect(author)
          .createProject("p", "n", "d", ethers.parseEther("1"))
      ).to.be.revertedWithCustomError(crowdFunding, "EnforcedPause");
    });
  });

  // ─── fundProject ──────────────────────────────────────────────────────────

  describe("fundProject", function () {
    it("funds a project, updates state, emits event, and transfers ETH to author", async function () {
      const { crowdFunding, author, contributor } = await loadFixture(
        deployWithProjectFixture
      );
      const amount = ethers.parseEther("0.5");
      const authorBalanceBefore = await ethers.provider.getBalance(author.address);

      await expect(
        crowdFunding.connect(contributor).fundProject(0, { value: amount })
      )
        .to.emit(crowdFunding, "ProjectFunded")
        .withArgs("proj-1", amount);

      const project = await crowdFunding.projects(0);
      expect(project.funds).to.equal(amount);

      const authorBalanceAfter = await ethers.provider.getBalance(author.address);
      expect(authorBalanceAfter).to.be.gt(authorBalanceBefore);
    });

    it("records contribution in mapping", async function () {
      const { crowdFunding, contributor } = await loadFixture(
        deployWithProjectFixture
      );
      const amount = ethers.parseEther("0.1");
      await crowdFunding.connect(contributor).fundProject(0, { value: amount });

      const contribs = await crowdFunding.getContributions("proj-1");
      expect(contribs.length).to.equal(1);
      expect(contribs[0].contributor).to.equal(contributor.address);
      expect(contribs[0].value).to.equal(amount);
    });

    it("reverts with AuthorCannotFundOwnProject", async function () {
      const { crowdFunding, author } = await loadFixture(deployWithProjectFixture);
      await expect(
        crowdFunding
          .connect(author)
          .fundProject(0, { value: ethers.parseEther("0.1") })
      ).to.be.revertedWithCustomError(crowdFunding, "AuthorCannotFundOwnProject");
    });

    it("reverts with FundValueMustBeGreaterThanZero if value is 0", async function () {
      const { crowdFunding, contributor } = await loadFixture(
        deployWithProjectFixture
      );
      await expect(
        crowdFunding.connect(contributor).fundProject(0, { value: 0 })
      ).to.be.revertedWithCustomError(crowdFunding, "FundValueMustBeGreaterThanZero");
    });

    it("reverts with ProjectNotReceivingFunds when project is closed", async function () {
      const { crowdFunding, author, contributor } = await loadFixture(
        deployWithProjectFixture
      );
      await crowdFunding.connect(author).changeProjectState(1, 0);
      await expect(
        crowdFunding
          .connect(contributor)
          .fundProject(0, { value: ethers.parseEther("0.1") })
      ).to.be.revertedWithCustomError(crowdFunding, "ProjectNotReceivingFunds");
    });

    it("reverts with EnforcedPause when contract is paused", async function () {
      const { crowdFunding, owner, contributor } = await loadFixture(
        deployWithProjectFixture
      );
      await crowdFunding.connect(owner).pause();
      await expect(
        crowdFunding
          .connect(contributor)
          .fundProject(0, { value: ethers.parseEther("0.1") })
      ).to.be.revertedWithCustomError(crowdFunding, "EnforcedPause");
    });
  });

  // ─── changeProjectState ───────────────────────────────────────────────────

  describe("changeProjectState", function () {
    it("allows author to change state and emits event", async function () {
      const { crowdFunding, author } = await loadFixture(deployWithProjectFixture);
      await expect(crowdFunding.connect(author).changeProjectState(1, 0))
        .to.emit(crowdFunding, "ProjectStateChanged")
        .withArgs("proj-1", 1);

      const project = await crowdFunding.projects(0);
      expect(project.state).to.equal(1n);
    });

    it("reverts with CallerIsNotProjectAuthor", async function () {
      const { crowdFunding, other } = await loadFixture(deployWithProjectFixture);
      await expect(
        crowdFunding.connect(other).changeProjectState(1, 0)
      ).to.be.revertedWithCustomError(crowdFunding, "CallerIsNotProjectAuthor");
    });

    it("reverts with StateAlreadyCurrent if state unchanged", async function () {
      const { crowdFunding, author } = await loadFixture(deployWithProjectFixture);
      await expect(
        crowdFunding.connect(author).changeProjectState(0, 0)
      ).to.be.revertedWithCustomError(crowdFunding, "StateAlreadyCurrent");
    });
  });

  // ─── Pausable (OpenZeppelin v5) ───────────────────────────────────────────

  describe("Pausable (OZ v5)", function () {
    it("owner can pause and unpause", async function () {
      const { crowdFunding, owner } = await loadFixture(deployCrowdFundingFixture);
      await crowdFunding.connect(owner).pause();
      expect(await crowdFunding.paused()).to.equal(true);

      await crowdFunding.connect(owner).unpause();
      expect(await crowdFunding.paused()).to.equal(false);
    });

    it("non-owner cannot pause", async function () {
      const { crowdFunding, other } = await loadFixture(deployCrowdFundingFixture);
      await expect(
        crowdFunding.connect(other).pause()
      ).to.be.revertedWithCustomError(crowdFunding, "OwnableUnauthorizedAccount");
    });
  });

  // ─── Ownable (OpenZeppelin v5) ────────────────────────────────────────────

  describe("Ownable (OZ v5)", function () {
    it("allows owner to transfer ownership", async function () {
      const { crowdFunding, owner, other } = await loadFixture(
        deployCrowdFundingFixture
      );
      await crowdFunding.connect(owner).transferOwnership(other.address);
      expect(await crowdFunding.owner()).to.equal(other.address);
    });

    it("non-owner cannot transfer ownership", async function () {
      const { crowdFunding, contributor, other } = await loadFixture(
        deployCrowdFundingFixture
      );
      await expect(
        crowdFunding.connect(contributor).transferOwnership(other.address)
      ).to.be.revertedWithCustomError(crowdFunding, "OwnableUnauthorizedAccount");
    });
  });
});
