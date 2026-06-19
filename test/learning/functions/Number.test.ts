import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";
import { Number__factory } from "../../../typechain-types/factories/contracts/learning/functions/Number__factory";
import type { Number as ContractNumber } from "../../../typechain-types/contracts/learning/functions/Number";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("Number (learning/functions)", function () {
  async function deployNumberFixture() {
    const [owner]: HardhatEthersSigner[] = await ethers.getSigners();
    const number: ContractNumber = await new Number__factory(owner).deploy();
    return { number };
  }

  it("changeNumber returns the negation of the internal constant (−1948)", async function () {
    const { number } = await loadFixture(deployNumberFixture);
    // changeNumber is non-view but pure in practice — staticCall to read return value
    const result = await number.changeNumber.staticCall();
    expect(result).to.equal(-1948n);
  });

  it("changeNumber always returns the same value", async function () {
    const { number } = await loadFixture(deployNumberFixture);
    const a = await number.changeNumber.staticCall();
    const b = await number.changeNumber.staticCall();
    expect(a).to.equal(b);
  });
});
