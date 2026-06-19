import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";
import { User__factory } from "../../../typechain-types";
import type { User } from "../../../typechain-types";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("User (learning/enums)", function () {
  async function deployUserFixture() {
    const [owner]: HardhatEthersSigner[] = await ethers.getSigners();
    const user: User = await new User__factory(owner).deploy();
    return { user, owner };
  }

  it("starts with Inactive state (1)", async function () {
    const { user } = await loadFixture(deployUserFixture);
    expect(await user.state()).to.equal(1n); // Inactive = 1
  });

  it("changeState sets state to Active (0)", async function () {
    const { user } = await loadFixture(deployUserFixture);
    await user.changeState(0);
    expect(await user.state()).to.equal(0n);
  });

  it("changeState can toggle back to Inactive (1)", async function () {
    const { user } = await loadFixture(deployUserFixture);
    await user.changeState(0);
    await user.changeState(1);
    expect(await user.state()).to.equal(1n);
  });
});
