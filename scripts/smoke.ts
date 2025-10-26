import { ethers } from "hardhat";

async function main() {
  const bridge = await ethers.getContractAt("SuiBridge", process.env.BRIDGE_ADDRESS!);
  const w = await ethers.getContractAt("WrappedSui721", process.env.WSUI721_ADDRESS!);

  const [me] = await ethers.getSigners();
  console.log("Deployer:", me.address);

  // if Bridge has an admin setter for the mirror, set it (depends on your SuiBridge.sol):
  // const tx = await bridge.setWrapped721(w.target);
  // await tx.wait();

  // Dry-run a “bridge-in” mint call (your real flow will call from the relayer after Sui event):
  // This assumes SuiBridge exposes something like mintWrapped(to, id, uri, suiDigest)
  // Replace with your actual function name/signature.
  // const tx2 = await bridge.mintWrapped(
  //   me.address,
  //   12345,
  //   "ipfs://example-metadata.json",
  //   "0xdead...beef" // fake Sui digest for test
  // );
  // await tx2.wait();

  console.log("OK: contracts reachable");
}
main().catch((e) => { console.error(e); process.exit(1); });