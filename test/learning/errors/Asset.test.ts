import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";
import { Asset__factory } from "../../../typechain-types/factories/contracts/learning/errors/Asset__factory";
import type { Asset } from "../../../typechain-types/contracts/learning/errors/Asset";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("Asset (learning/errors)", function () {
  async function deployAssetFixture() {
    const [owner]: HardhatEthersSigner[] = await ethers.getSigners();
    const asset: Asset = await new Asset__factory(owner).deploy();
    return { asset };
  }

  it("initial state is 'onSale'", async function () {
    const { asset } = await loadFixture(deployAssetFixture);
    expect(await asset.state()).to.equal("onSale");
  });

  it("changeState(0) sets state to 'onSale'", async function () {
    const { asset } = await loadFixture(deployAssetFixture);
    await asset.changeState(1);
    await asset.changeState(0);
    expect(await asset.state()).to.equal("onSale");
  });

  it("changeState(1) sets state to 'notForSale'", async function () {
    const { asset } = await loadFixture(deployAssetFixture);
    await asset.changeState(1);
    expect(await asset.state()).to.equal("notForSale");
  });

  it("changeState(2) reverts with StateNotDefined(2)", async function () {
    const { asset } = await loadFixture(deployAssetFixture);
    await expect(asset.changeState(2))
      .to.be.revertedWithCustomError(asset, "StateNotDefined")
      .withArgs(2);
  });

  it("changeState with any value > 1 reverts with StateNotDefined", async function () {
    const { asset } = await loadFixture(deployAssetFixture);
    await expect(asset.changeState(99))
      .to.be.revertedWithCustomError(asset, "StateNotDefined")
      .withArgs(99);
  });
});
