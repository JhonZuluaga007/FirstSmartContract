import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";
import { Sum__factory } from "../../../typechain-types";
import type { Sum } from "../../../typechain-types";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("Sum (learning/functions)", function () {
  async function deploySumFixture() {
    const [owner]: HardhatEthersSigner[] = await ethers.getSigners();
    const sumContract: Sum = await new Sum__factory(owner).deploy();
    return { sumContract };
  }

  it("sum(3, 5) returns 8", async function () {
    const { sumContract } = await loadFixture(deploySumFixture);
    expect(await sumContract.sum(3, 5)).to.equal(8n);
  });

  it("sum(-10, 4) returns -6", async function () {
    const { sumContract } = await loadFixture(deploySumFixture);
    expect(await sumContract.sum(-10, 4)).to.equal(-6n);
  });

  it("sum(0, 0) returns 0", async function () {
    const { sumContract } = await loadFixture(deploySumFixture);
    expect(await sumContract.sum(0, 0)).to.equal(0n);
  });

  it("sum(1000, -1000) returns 0", async function () {
    const { sumContract } = await loadFixture(deploySumFixture);
    expect(await sumContract.sum(1000, -1000)).to.equal(0n);
  });

  it("sum with both negative numbers", async function () {
    const { sumContract } = await loadFixture(deploySumFixture);
    expect(await sumContract.sum(-3, -7)).to.equal(-10n);
  });
});
