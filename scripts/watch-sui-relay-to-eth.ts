// scripts/watch-sui-relay-to-eth.ts
import "dotenv/config";
import { ethers } from "ethers";
import { SuiClient, getFullnodeUrl } from "@mysten/sui/client";

// 👇 load ABI JSON compiled by Hardhat (note the .. from /scripts)
const SuiBridgeJson = require("../artifacts/contracts/SuiBridge.sol/SuiBridge.json");
const SuiBridgeAbi = SuiBridgeJson.abi as any;

async function main() {
  // ---- env
  const RPC = process.env.SEPOLIA_RPC_URL!;
  const PRIV = (process.env.RELAYER_EVM_PRIVATE_KEY || process.env.PRIVATE_KEY)!;
  const BRIDGE = process.env.BRIDGE_ADDRESS!;
  const EVENT_TYPE = process.env.SUI_EVENT_TYPE_LOCKED!; // e.g. 0x<your_pkg_id>::bridge::Locked
  const SUI_NODE = process.env.SUI_FULLNODE || getFullnodeUrl("testnet");

  // ---- EVM side
  const provider = new ethers.JsonRpcProvider(RPC);
  const wallet = new ethers.Wallet(PRIV, provider);
  const bridge = new ethers.Contract(BRIDGE, SuiBridgeAbi, wallet);

  console.log("Relayer started. EVM:", await wallet.getAddress());
  console.log("Bridge:", BRIDGE);
  console.log("Sui event type:", EVENT_TYPE);

  // ---- Sui side
  const sui = new SuiClient({ url: SUI_NODE });

  // simple in-memory de-dupe
  const seen = new Set<string>();
  let cursor: string | null = null;
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  while (true) {
    try {
      const res = await sui.queryEvents({
        query: { MoveEventType: EVENT_TYPE }, // avoid “split” error
        cursor: cursor || undefined,
        order: "ascending",
        limit: 50,
      });

      for (const ev of res.data) {
        const digest = ev.id.txDigest as string;
        if (seen.has(digest)) continue;

        const p = ev.parsedJson as any;
        if (!p) continue;

        // adjust field names to what your Move event emits
        const to = (p.to_addr || p.to || p.recipient) as string;
        const tokenId = BigInt(p.token_id || p.id || p.tokenId);
        const uri = (p.uri || p.metadata || "") as string;

        console.log("→ Relay", { to, tokenId: tokenId.toString(), uri, digest });

        // If your bridge method name differs, change it here
        const tx = await bridge.mintWrapped(to, tokenId, uri, digest);
        await tx.wait();
        console.log("✓ Minted on ETH:", tx.hash);

        seen.add(digest);
      }

      cursor = res.nextCursor || cursor;
    } catch (e) {
      console.error("poll error:", e);
      await sleep(3000);
    }
    await sleep(4000);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});