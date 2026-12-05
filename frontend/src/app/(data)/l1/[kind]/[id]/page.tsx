"use client";

import { use, useEffect, useState } from "react";
import { formatEther, type Hex as HexString } from "viem";
import { chains } from "@/config/chain";
import { deviceClient } from "@/lib/client";
import { ErrorState, Panel, Row, Skeleton } from "@/components/ui";

/**
 * Minimal viewer for the LOCKSTEP L1, which has no public block explorer. Every device-chain link
 * in the app points here; the data is read live from the L1 RPC shown on the page.
 */
type Entry = [string, string];

async function load(kind: string, id: string): Promise<Entry[]> {
  if (kind === "tx") {
    const hash = id as HexString;
    const [tx, r] = await Promise.all([deviceClient.getTransaction({ hash }), deviceClient.getTransactionReceipt({ hash })]);
    const block = await deviceClient.getBlock({ blockNumber: r.blockNumber });
    return [
      ["Status", r.status === "success" ? "Success" : "Reverted"],
      ["Block", r.blockNumber.toString()],
      ["Time (UTC)", new Date(Number(block.timestamp) * 1000).toISOString()],
      ["From", tx.from],
      ["To", r.contractAddress ? `${r.contractAddress} (created)` : (tx.to ?? "")],
      ["Gas used", r.gasUsed.toString()],
      ["Events emitted", r.logs.length.toString()],
      ["Input (first 10 bytes)", tx.input.slice(0, 22)],
    ];
  }
  if (kind === "address") {
    const address = id as HexString;
    const [code, balance] = await Promise.all([deviceClient.getCode({ address }), deviceClient.getBalance({ address })]);
    return [
      ["Type", code && code !== "0x" ? `Contract (${(code.length - 2) / 2} bytes of code)` : "Account (no code)"],
      ["Balance", `${formatEther(balance)} STEP`],
    ];
  }
  if (kind === "block") {
    const b = await deviceClient.getBlock({ blockNumber: BigInt(id) });
    return [
      ["Hash", b.hash ?? ""],
      ["Time (UTC)", new Date(Number(b.timestamp) * 1000).toISOString()],
      ["Transactions", b.transactions.length.toString()],
      ["Gas used", b.gasUsed.toString()],
    ];
  }
  throw new Error(`unknown kind "${kind}"`);
}

export default function L1Viewer({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = use(params);
  const [rows, setRows] = useState<Entry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    load(kind, id).then(setRows, (e: Error) => setError(e.message));
  }, [kind, id]);

  const c = chains.device;
  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm text-muted">
          {c.chain.name} · chain ID {c.chain.id}
        </p>
        <h1 className="break-all font-mono text-lg font-bold text-ink">{id}</h1>
      </header>
      {error ? (
        <ErrorState title="Could not read the L1" detail={error} />
      ) : (
        <Panel title={kind === "tx" ? "Transaction" : kind === "address" ? "Address" : "Block"}>
          <dl className="px-5 py-2">
            {rows
              ? rows.map(([k, v]) => (
                  <Row key={k} label={k}>
                    <span className="break-all font-mono text-sm">{v}</span>
                  </Row>
                ))
              : <Skeleton className="w-64" />}
          </dl>
        </Panel>
      )}
      <p className="text-xs text-muted">
        Read live from the L1 RPC <span className="break-all font-mono">{c.rpcUrl}</span>. The L1 has no public block
        explorer; anyone can check the same data with <span className="font-mono">cast receipt</span> or{" "}
        <span className="font-mono">cast code</span> against this RPC.
      </p>
    </div>
  );
}
