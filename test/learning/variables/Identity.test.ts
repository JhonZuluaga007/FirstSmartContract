import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";
import { Identity__factory } from "../../../typechain-types";
import type { Identity } from "../../../typechain-types";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("Identity (learning/variables)", function () {
  async function deployIdentityFixture() {
    const [deployer]: HardhatEthersSigner[] = await ethers.getSigners();
    const identity: Identity = await new Identity__factory(deployer).deploy(42, true, "Alice");
    return { identity, deployer };
  }

  it("sets idNumber from constructor", async function () {
    const { identity } = await loadFixture(deployIdentityFixture);
    expect(await identity.idNumber()).to.equal(42n);
  });

  it("sets isWorking from constructor", async function () {
    const { identity } = await loadFixture(deployIdentityFixture);
    expect(await identity.isWorking()).to.equal(true);
  });

  it("sets name from constructor", async function () {
    const { identity } = await loadFixture(deployIdentityFixture);
    expect(await identity.name()).to.equal("Alice");
  });

  it("sets wallet to deployer (msg.sender)", async function () {
    const { identity, deployer } = await loadFixture(deployIdentityFixture);
    expect(await identity.wallet()).to.equal(deployer.address);
  });

  it("accepts isWorking = false", async function () {
    const [deployer]: HardhatEthersSigner[] = await ethers.getSigners();
    const identity: Identity = await new Identity__factory(deployer).deploy(1, false, "Bob");
    expect(await identity.isWorking()).to.equal(false);
    expect(await identity.idNumber()).to.equal(1n);
    expect(await identity.name()).to.equal("Bob");
  });
});
