import { ethers } from "hardhat";
import { CrowdFundingOZ__factory } from "../../typechain-types";
import type { CrowdFundingOZ } from "../../typechain-types";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

// ─── Logger ───────────────────────────────────────────────────────────────────

const B = "\x1b[1m";
const DIM = "\x1b[2m";
const G = "\x1b[32m";
const R = "\x1b[31m";
const Y = "\x1b[33m";
const C = "\x1b[36m";
const X = "\x1b[0m";

let failures = 0;

function header(title: string): void {
  console.log(`\n${B}${"─".repeat(62)}${X}`);
  console.log(`${B}${C}  ${title}${X}`);
  console.log(`${B}${"─".repeat(62)}${X}\n`);
}

function pass(label: string, detail = ""): void {
  console.log(`  ${G}✅ PASS${X}    ${label}${detail ? `  ${DIM}→  ${detail}${X}` : ""}`);
}

function fail(label: string, detail = ""): void {
  failures++;
  console.log(`  ${R}❌ FAIL${X}    ${label}${detail ? `  →  ${detail}` : ""}`);
}

function expectedRevert(label: string, errorName: string): void {
  console.log(`  ${Y}🔒 REVERT${X}   ${label}  ${DIM}→  ${errorName}${X}`);
}

function ethLog(label: string, value: bigint): void {
  const sign = value >= 0n ? "+" : "";
  console.log(`  ${C}💸 ETH${X}     ${label}: ${sign}${ethers.formatEther(value)} ETH`);
}

function stateLog(label: string, value: unknown): void {
  console.log(`  📋 STATE    ${label}: ${value}`);
}

function assert(condition: boolean, label: string, detail = ""): void {
  if (condition) {
    pass(label, detail);
  } else {
    fail(label, `assertion failed${detail ? ": " + detail : ""}`);
  }
}

async function expectRevert(
  promise: Promise<unknown>,
  errorName: string,
  label: string
): Promise<void> {
  try {
    await promise;
    fail(label, `expected '${errorName}' but tx succeeded`);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes(errorName)) {
      expectedRevert(label, errorName);
    } else {
      fail(label, `expected '${errorName}' — got: ${msg.slice(0, 80)}`);
    }
  }
}

// ─── Scenario 1 — Happy Path: Create → Fund → Close → Reopen → Fund ─────────

async function scenario1(
  c: CrowdFundingOZ,
  author: HardhatEthersSigner,
  c1: HardhatEthersSigner,
  c2: HardhatEthersSigner,
  c3: HardhatEthersSigner
): Promise<void> {
  header("SCENARIO 1 — Happy Path: Create → Fund → Close → Reopen → Fund");

  // Create project (index 0)
  await c.connect(author).createProject(
    "proj-alpha",
    "Alpha Project",
    "First crowdfunding project on-chain",
    ethers.parseEther("2")
  );
  pass("createProject", '"proj-alpha" — index 0, goal 2 ETH');

  // Contributor 1 funds 0.5 ETH
  const authorBefore = await ethers.provider.getBalance(author.address);
  await c.connect(c1).fundProject(0, { value: ethers.parseEther("0.5") });
  const authorAfter = await ethers.provider.getBalance(author.address);
  pass("fundProject (contributor1)", "0.5 ETH");
  ethLog("Author balance change", authorAfter - authorBefore);

  // Contributor 2 funds 1.0 ETH
  await c.connect(c2).fundProject(0, { value: ethers.parseEther("1.0") });
  pass("fundProject (contributor2)", "1.0 ETH");

  const mid = await c.projects(0);
  assert(
    mid.funds === ethers.parseEther("1.5"),
    "project.funds accumulation",
    `${ethers.formatEther(mid.funds)} ETH`
  );

  // Author closes project
  await c.connect(author).changeProjectState(1, 0);
  const closed = await c.projects(0);
  assert(closed.state === 1n, "project.state after close", "Closed (1)");

  // Contributor 3 tries to fund closed project
  await expectRevert(
    c.connect(c3).fundProject(0, { value: ethers.parseEther("0.1") }),
    "ProjectNotReceivingFunds",
    "fundProject on closed project"
  );

  // Author reopens project
  await c.connect(author).changeProjectState(0, 0);
  pass("changeProjectState", "Closed → Opened");

  // Contributor 3 funds 0.5 ETH after reopen
  await c.connect(c3).fundProject(0, { value: ethers.parseEther("0.5") });
  pass("fundProject (contributor3 after reopen)", "0.5 ETH");

  const final = await c.projects(0);
  assert(
    final.funds === ethers.parseEther("2.0"),
    "project.funds reaches goal",
    `${ethers.formatEther(final.funds)} ETH ✓`
  );

  // Verify contribution history (c1 + c2 + c3 = 3 entries)
  const contribs = await c.getContributions("proj-alpha");
  assert(contribs.length === 3, "getContributions count", "3 entries");
  stateLog("Contributions", contribs.map((x) => `${x.contributor.slice(0, 8)}… ${ethers.formatEther(x.value)} ETH`).join(" | "));
}

// ─── Scenario 2 — Multiple Projects Simultaneously ───────────────────────────

async function scenario2(
  c: CrowdFundingOZ,
  author1: HardhatEthersSigner,
  author2: HardhatEthersSigner,
  c1: HardhatEthersSigner,
  c2: HardhatEthersSigner
): Promise<void> {
  header("SCENARIO 2 — Multiple Projects Running Simultaneously");

  // author1 creates proj-beta (index 1)
  await c.connect(author1).createProject(
    "proj-beta",
    "Beta Project",
    "Second project by author1",
    ethers.parseEther("5")
  );
  pass("createProject (author1)", '"proj-beta" — index 1, goal 5 ETH');

  // author2 creates proj-gamma (index 2)
  await c.connect(author2).createProject(
    "proj-gamma",
    "Gamma Project",
    "First project by author2",
    ethers.parseEther("3")
  );
  pass("createProject (author2)", '"proj-gamma" — index 2, goal 3 ETH');

  const count = await c.getProjectsCount();
  assert(count === 3n, "getProjectsCount", "3 projects total (alpha + beta + gamma)");

  // Fund each project independently
  await c.connect(c1).fundProject(1, { value: ethers.parseEther("0.3") });
  pass("fundProject (c1 → proj-beta)", "0.3 ETH");

  await c.connect(c2).fundProject(2, { value: ethers.parseEther("0.7") });
  pass("fundProject (c2 → proj-gamma)", "0.7 ETH");

  // Verify contributions are isolated per project
  const betaContribs = await c.getContributions("proj-beta");
  assert(betaContribs.length === 1, "proj-beta contributions count", "1");
  assert(
    betaContribs[0].value === ethers.parseEther("0.3"),
    "proj-beta contribution amount",
    "0.3 ETH"
  );

  const gammaContribs = await c.getContributions("proj-gamma");
  assert(gammaContribs.length === 1, "proj-gamma contributions count", "1");
  assert(
    gammaContribs[0].value === ethers.parseEther("0.7"),
    "proj-gamma contribution amount",
    "0.7 ETH"
  );

  stateLog("proj-beta.funds", `${ethers.formatEther((await c.projects(1)).funds)} ETH`);
  stateLog("proj-gamma.funds", `${ethers.formatEther((await c.projects(2)).funds)} ETH`);
}

// ─── Scenario 3 — Emergency Stop (Pause / Unpause) ───────────────────────────

async function scenario3(
  c: CrowdFundingOZ,
  owner: HardhatEthersSigner,
  author: HardhatEthersSigner,
  contributor: HardhatEthersSigner
): Promise<void> {
  header("SCENARIO 3 — Emergency Stop (Pause / Unpause)");

  // Owner pauses the contract
  await c.connect(owner).pause();
  assert(await c.paused() === true, "contract.paused()", "true");

  // createProject must fail while paused
  await expectRevert(
    c.connect(author).createProject(
      "proj-blocked",
      "Blocked",
      "Should never be created",
      ethers.parseEther("1")
    ),
    "EnforcedPause",
    "createProject while paused"
  );

  // fundProject must fail while paused
  await expectRevert(
    c.connect(contributor).fundProject(0, { value: ethers.parseEther("0.1") }),
    "EnforcedPause",
    "fundProject while paused"
  );

  // Owner unpauses
  await c.connect(owner).unpause();
  assert(await c.paused() === false, "contract.paused()", "false after unpause");

  // Operations succeed after unpause
  await c.connect(author).createProject(
    "proj-delta",
    "Delta Project",
    "Created after emergency stop lifted",
    ethers.parseEther("1")
  );
  pass("createProject after unpause", '"proj-delta" — index 3');

  await c.connect(contributor).fundProject(3, { value: ethers.parseEther("0.2") });
  pass("fundProject after unpause", "0.2 ETH to proj-delta");

  const count = await c.getProjectsCount();
  stateLog("Total projects", `${count} (alpha, beta, gamma, delta)`);
}

// ─── Scenario 4 — Access Control Boundaries ──────────────────────────────────

async function scenario4(
  c: CrowdFundingOZ,
  owner: HardhatEthersSigner,
  author: HardhatEthersSigner,
  contributor: HardhatEthersSigner,
  newOwner: HardhatEthersSigner
): Promise<void> {
  header("SCENARIO 4 — Access Control Boundaries");

  // Non-author cannot change project state
  await expectRevert(
    c.connect(contributor).changeProjectState(1, 0),
    "CallerIsNotProjectAuthor",
    "changeProjectState by non-author"
  );

  // Author cannot fund their own project (proj-alpha index 0, authored by author1)
  await expectRevert(
    c.connect(author).fundProject(0, { value: ethers.parseEther("0.1") }),
    "AuthorCannotFundOwnProject",
    "fundProject by own author"
  );

  // Non-owner cannot pause
  await expectRevert(
    c.connect(contributor).pause(),
    "OwnableUnauthorizedAccount",
    "pause() by non-owner"
  );

  // Author cannot set state to same value (proj-alpha is currently Opened)
  await expectRevert(
    c.connect(author).changeProjectState(0, 0),
    "StateAlreadyCurrent",
    "changeProjectState to same state"
  );

  // Zero value fund
  await expectRevert(
    c.connect(contributor).fundProject(0, { value: 0n }),
    "FundValueMustBeGreaterThanZero",
    "fundProject with 0 ETH"
  );

  // Owner transfers ownership
  const ownerBefore = await c.owner();
  assert(ownerBefore === owner.address, "owner before transfer", `${ownerBefore.slice(0, 10)}…`);

  await c.connect(owner).transferOwnership(newOwner.address);
  const ownerAfter = await c.owner();
  assert(ownerAfter === newOwner.address, "owner after transfer", `${ownerAfter.slice(0, 10)}…`);

  // New owner can execute admin actions
  await c.connect(newOwner).pause();
  assert(await c.paused() === true, "pause() by new owner", "confirmed");
  await c.connect(newOwner).unpause();
  pass("transferOwnership + admin verification", "new owner fully operational");
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  console.log(`\n${B}${"═".repeat(62)}${X}`);
  console.log(`${B}${C}  CrowdFundingOZ — Functional Blockchain Simulation${X}`);
  console.log(`${B}${"═".repeat(62)}${X}`);

  const network = await ethers.provider.getNetwork();
  const [owner, author1, author2, contributor1, contributor2, contributor3, newOwner] =
    await ethers.getSigners();

  console.log(`\n  Deploying CrowdFundingOZ on network: ${B}${network.name}${X}`);

  const factory = new CrowdFundingOZ__factory(owner);
  const contract = await factory.deploy();
  await contract.waitForDeployment();

  stateLog("Contract address", await contract.getAddress());
  stateLog("Owner            ", owner.address);
  stateLog("Accounts ready   ", "7 signers (owner, 2 authors, 3 contributors, newOwner)");

  // Run all 4 scenarios sequentially — shared blockchain state, no resets
  await scenario1(contract, author1, contributor1, contributor2, contributor3);
  await scenario2(contract, author1, author2, contributor1, contributor2);
  await scenario3(contract, owner, author1, contributor1);
  await scenario4(contract, owner, author1, contributor1, newOwner);

  // ─── Final Summary ────────────────────────────────────────────────────────
  console.log(`\n${B}${"═".repeat(62)}${X}`);
  if (failures === 0) {
    console.log(`${B}${G}  ✅  ALL SCENARIOS PASSED — 0 failures${X}`);
  } else {
    console.log(`${B}${R}  ❌  ${failures} FAILURE(S) DETECTED — review output above${X}`);
  }
  console.log(`${B}${"═".repeat(62)}${X}\n`);

  if (failures > 0) process.exitCode = 1;
}

main().catch((error: Error) => {
  console.error(`\n${R}Fatal error:${X}`, error.message);
  process.exitCode = 1;
});
