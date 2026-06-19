import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";
import { Asset__factory } from "../../../typechain-types/factories/contracts/learning/functions/Name.sol/Asset__factory";
import type { Asset } from "../../../typechain-types/contracts/learning/functions/Name.sol/Asset";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("Asset (learning/functions/Name)", function () {
  async function deployNameFixture() {
    const [owner]: HardhatEthersSigner[] = await ethers.getSigners();
    const asset: Asset = await new Asset__factory(owner).deploy();
    return { asset };
  }

  it("getName returns 'JohnCoin'", async function () {
    const { asset } = await loadFixture(deployNameFixture);
    expect(await asset.getName()).to.equal("JohnCoin");
  });

  it("getName is consistent across multiple calls", async function () {
    const { asset } = await loadFixture(deployNameFixture);
    expect(await asset.getName()).to.equal(await asset.getName());
  });
});
