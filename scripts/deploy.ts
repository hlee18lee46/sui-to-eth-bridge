import { ethers } from "hardhat";

async function main() {
  const relayer = process.env.BRIDGE_RELAYER || (await ethers.getSigners())[0].address;

  const Bridge = await ethers.getContractFactory("SuiBridge");
  const bridge = await Bridge.deploy(relayer);
  await bridge.waitForDeployment();

  const bridgeAddr = await bridge.getAddress();
  const wrappedAddr = await bridge.wrapped();

  console.log("SuiBridge:", bridgeAddr);
  console.log("WrappedSui721:", wrappedAddr);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});