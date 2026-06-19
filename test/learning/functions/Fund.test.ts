import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";
import { Fund__factory } from "../../../typechain-types";
import type { Fund } from "../../../typechain-types";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("Fund (learning/functions)", function () {
  async function deployFundFixture() {
    const [owner, receiver]: HardhatEthersSigner[] = await ethers.getSigners();
    const fund: Fund = await new Fund__factory(owner).deploy();
    return { fund, owner, receiver };
  }

  it("sendEther transfers ETH to receiver", async function () {
    const { fund, owner, receiver } = await loadFixture(deployFundFixture);
    const amount = ethers.parseEther("1");
    const balanceBefore = await ethers.provider.getBalance(receiver.address);
    await fund.connect(owner).sendEther(receiver.address, { value: amount });
    const balanceAfter = await ethers.provider.getBalance(receiver.address);
    expect(balanceAfter - balanceBefore).to.equal(amount);
  });

  it("sendEther with 0 value sends nothing", async function () {
    const { fund, owner, receiver } = await loadFixture(deployFundFixture);
    const balanceBefore = await ethers.provider.getBalance(receiver.address);
    await fund.connect(owner).sendEther(receiver.address, { value: 0 });
    const balanceAfter = await ethers.provider.getBalance(receiver.address);
    expect(balanceAfter).to.equal(balanceBefore);
  });

  it("sendEther forwards partial ETH amounts", async function () {
    const { fund, owner, receiver } = await loadFixture(deployFundFixture);
    const amount = ethers.parseEther("0.5");
    const balanceBefore = await ethers.provider.getBalance(receiver.address);
    await fund.connect(owner).sendEther(receiver.address, { value: amount });
    const balanceAfter = await ethers.provider.getBalance(receiver.address);
    expect(balanceAfter - balanceBefore).to.equal(amount);
  });
});
