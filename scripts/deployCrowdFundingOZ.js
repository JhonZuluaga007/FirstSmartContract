const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying CrowdFundingOZ with account:", deployer.address);

  const CrowdFundingOZ = await hre.ethers.getContractFactory("CrowdFundingOZ");
  const crowdFunding = await CrowdFundingOZ.deploy();
  await crowdFunding.waitForDeployment();

  const address = await crowdFunding.getAddress();
  console.log("CrowdFundingOZ deployed to:", address);
  console.log("Owner:", await crowdFunding.owner());
  console.log("Paused:", await crowdFunding.paused());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
