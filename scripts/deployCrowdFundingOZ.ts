import { ethers } from "hardhat";

async function main(): Promise<void> {
  const [deployer] = await ethers.getSigners();

  console.log("Deploying CrowdFundingOZ with account:", deployer.address);
  console.log(
    "Account balance:",
    (await ethers.provider.getBalance(deployer.address)).toString()
  );

  const CrowdFundingOZ = await ethers.getContractFactory("CrowdFundingOZ");
  const crowdFunding = await CrowdFundingOZ.deploy();
  await crowdFunding.waitForDeployment();

  const address = await crowdFunding.getAddress();

  console.log("─────────────────────────────────────────");
  console.log("CrowdFundingOZ deployed to:", address);
  console.log("Owner:                     ", await crowdFunding.owner());
  console.log("Paused:                    ", await crowdFunding.paused());
  console.log("─────────────────────────────────────────");
}

main().catch((error: Error) => {
  console.error(error);
  process.exitCode = 1;
});
