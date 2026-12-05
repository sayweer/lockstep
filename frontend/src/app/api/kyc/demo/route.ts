import { isAddress } from "viem";
import { investorRegistryAbi } from "@/abi/InvestorRegistry";
import { contracts } from "@/config/contracts";
import { failure, json, readBody, relayerClients, withNonceRetry } from "@/lib/server/relayer";

export const runtime = "nodejs";

const TIER_SENIOR = 1;
const VALID_SECONDS = 7n * 24n * 60n * 60n;

/**
 * POST /api/kyc/demo {address} -> {txHash} | {alreadyVerified: true}
 * MOCK KYC provider: gives any address senior tier (1) for 7 days, so visitors can try the vaults.
 * Never touches an address that is already verified, so it cannot downgrade tier 2 or extend it.
 */
export async function POST(req: Request) {
  const body = await readBody(req);
  const address = body?.address;
  if (typeof address !== "string" || !isAddress(address)) return json({ error: "address must be an EVM address" }, 400);
  try {
    const { account, publicClient, walletClient } = relayerClients("money");
    const registry = { address: contracts.investorRegistry, abi: investorRegistryAbi } as const;
    if (await publicClient.readContract({ ...registry, functionName: "isVerified", args: [address, TIER_SENIOR] })) {
      return json({ alreadyVerified: true });
    }
    const { timestamp } = await publicClient.getBlock();
    const { request } = await publicClient.simulateContract({
      ...registry,
      account,
      functionName: "setInvestor",
      args: [address, TIER_SENIOR, timestamp + VALID_SECONDS],
    });
    const txHash = await withNonceRetry(() => walletClient.writeContract(request));
    return json({ txHash });
  } catch (e) {
    return failure(e);
  }
}
