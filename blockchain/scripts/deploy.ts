import { network } from "hardhat";

async function main() {
  const { ethers } = await network.connect();

  const ReportRegistry = await ethers.getContractFactory("ReportRegistry");

  const reportRegistry = await ReportRegistry.deploy();

  await reportRegistry.waitForDeployment();

  const address = await reportRegistry.getAddress();

  console.log("ReportRegistry deployed to:", address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});