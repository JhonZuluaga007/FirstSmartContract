import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";
import { Asset__factory } from "../../../typechain-types/factories/contracts/learning/events/Asset__factory";
import type { Asset } from "../../../typechain-types/contracts/learning/events/Asset";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("Asset (learning/events)", function () {
  async function deployAssetFixture() {
    const [owner, other]: HardhatEthersSigner[] = await ethers.getSigners();
    const asset: Asset = await new Asset__factory(owner).deploy();
    return { asset, owner, other };
  }

  it("initial tokenName is 'PaloPoints'", async function () {
    const { asset } = await loadFixture(deployAssetFixture);
    expect(await asset.tokenName()).to.equal("PaloPoints");
  });

  it("changeName updates tokenName", async function () {
    const { asset } = await loadFixture(deployAssetFixture);
    await asset.changeName("NewToken");
    expect(await asset.tokenName()).to.equal("NewToken");
  });

  it("changeName emits ChangeName with caller address and new name", async function () {
    const { asset, owner } = await loadFixture(deployAssetFixture);
    await expect(asset.connect(owner).changeName("NewToken"))
      .to.emit(asset, "ChangeName")
      .withArgs(owner.address, "NewToken");
  });

  it("any account can change the name", async function () {
    const { asset, other } = await loadFixture(deployAssetFixture);
    await expect(asset.connect(other).changeName("AltToken"))
      .to.emit(asset, "ChangeName")
      .withArgs(other.address, "AltToken");
  });

  it("name can be changed multiple times", async function () {
    const { asset } = await loadFixture(deployAssetFixture);
    await asset.changeName("TokenA");
    await asset.changeName("TokenB");
    expect(await asset.tokenName()).to.equal("TokenB");
  });
});
