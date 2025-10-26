import { SuiClient, getFullnodeUrl } from "@mysten/sui/client";
import { ethers } from "ethers";
import BridgeAbi from "../eth-bridge/artifacts/contracts/SuiBridge.sol/SuiBridge.json";

const SUI_NET = process.env.NEXT_PUBLIC_SUI_NETWORK || "testnet";
const SUI_BRIDGE_PACKAGE = process.env.SUI_BRIDGE_PACKAGE!; // your published package id (gift_cards)
const EVM_RPC = process.env.SEPOLIA_RPC_URL!;
const RELAYER_PK = process.env.BRIDGE_RELAYER_PK!;
const BRIDGE_ADDR = process.env.BRIDGE_ADDR!;

async function main() {
  const sui = new SuiClient({ url: getFullnodeUrl(SUI_NET as any) });
  const provider = new ethers.JsonRpcProvider(EVM_RPC);
  const wallet = new ethers.Wallet(RELAYER_PK, provider);
  const bridge = new ethers.Contract(BRIDGE_ADDR, BridgeAbi.abi, wallet);

  // poll events (simple MVP)
  let cursor: string | null = null;
  setInterval(async () => {
    const ev = await sui.queryEvents({
      query: { MoveEventType: `${SUI_BRIDGE_PACKAGE}::bridge::LockedEvent` },
      order: "ascending",
      cursor,
      limit: 50,
    });
    cursor = ev.nextCursor ?? cursor;

    for (const e of ev.data) {
      const d = e.parsedJson as any;
      // Build MintMsg
      const msg = {
        suiObjectId: d.object_id,          // hex address (0x…)
        srcChainId: 7777,                  // pick an id for Sui
        to: /* your recipient ETH address decoded from dest_addr */,
        nonce: d.nonce,
        tokenURI: d.token_uri,
      };

      // Pack digest (must match Solidity)
      const digest = ethers.hashMessage(
        ethers.solidityPackedKeccak256(
          ["string","bytes32","uint16","uint256","address","uint64","bytes32"],
          ["SUI_LOCK", msg.suiObjectId, msg.srcChainId, 11155111, msg.to, msg.nonce, ethers.keccak256(ethers.toUtf8Bytes(msg.tokenURI))]
        )
      );

      const sig = await wallet.signMessage(ethers.getBytes(digest));

      // Submit on Sepolia
      const tx = await bridge.mintWrapped(msg, sig);
      await tx.wait();
      console.log("Minted wrapped NFT:", tx.hash);
    }
  }, 4000);
}

main().catch(console.error);