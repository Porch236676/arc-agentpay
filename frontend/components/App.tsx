"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther, isAddress } from "viem";
import { ConnectButton } from "./ConnectButton";
import { SendPanel } from "./SendPanel";
const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0") as `0x${string}`;
const FONT = 'ui-monospace, "Cascadia Code", "SF Mono", Menlo, monospace';
const fmt = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const usd = (w?: bigint) => w === undefined ? "0.00" : Number(formatEther(w)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ABI = [
  { name: "topUp", type: "function", stateMutability: "payable", inputs: [{ name: "provider", type: "address" }], outputs: [] },
  { name: "charge", type: "function", stateMutability: "nonpayable", inputs: [{ name: "user", type: "address" }, { name: "amount", type: "uint256" }, { name: "memo", type: "string" }], outputs: [] },
  { name: "withdrawCredit", type: "function", stateMutability: "nonpayable", inputs: [{ name: "provider", type: "address" }, { name: "amount", type: "uint256" }], outputs: [] },
  { name: "balanceOf", type: "function", stateMutability: "view", inputs: [{ name: "provider", type: "address" }, { name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "earned", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "total", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;
export default function App() {
  const { address, isConnected } = useAccount();
  const [tab, setTab] = useState<string>("fund");
  const [prov, setProv] = useState(""); const [amt, setAmt] = useState("");
  const [chg, setChg] = useState({ user: "", amount: "", memo: "" }); const [wd, setWd] = useState("");
  const { data: bal } = useReadContract({ address: ADDR, abi: ABI, functionName: "balanceOf", args: address && isAddress(prov) ? [prov as `0x${string}`, address] : undefined, query: { enabled: !!address && isAddress(prov) } });
  const { data: earned } = useReadContract({ address: ADDR, abi: ABI, functionName: "earned", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { writeContract, data: txHash, isPending, reset } = useWriteContract();
  const { isSuccess, isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: txHash, query: { enabled: !!txHash } });
  useEffect(() => { if (!isSuccess) return; reset(); setAmt(""); setChg({ user: "", amount: "", memo: "" }); setWd(""); }, [isSuccess]); // eslint-disable-line
  const busy = isPending || isConfirming;
  const W = (fn: string, args: any[], value?: bigint) => writeContract({ address: ADDR, abi: ABI, functionName: fn as any, args, value });
  return (<div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="sticky top-0 z-20 backdrop-blur-xl bg-[#0a0a0a]/80 border-b border-gray-800/80 px-5 sm:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="w-10 h-10 rounded-md bg-gradient-to-br from-zinc-500 to-zinc-700 grid place-items-center text-xl shadow-lg shadow-zinc-500/30">🤖</span><div className="leading-tight"><div className="text-[15px] font-bold text-zinc-100" style={{ fontFamily: FONT }}>Arc Agentpay</div><div className="text-[10px] text-gray-500" style={{ fontFamily: FONT }}>AI agent payments</div></div></div>
        <ConnectButton />
      </header>
      <main className="flex-1 w-full max-w-md mx-auto px-4 py-10 space-y-7">
        <div className="text-center space-y-2"><h1 className="text-3xl sm:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-zinc-300 to-zinc-400" style={{ fontFamily: FONT }}>Agent payments</h1><p className="text-gray-400 text-sm">Prefund AI agents with USDC credit; they spend as they work.</p></div>
        <div className="flex gap-1 bg-gray-900/60 border border-gray-800 rounded-2xl p-1 w-fit mx-auto">{([["fund","Fund"],["provider","Agent"],["send","Pay out"]] as const).map(([t, label]) => <button key={t} onClick={() => setTab(t as any)} className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${tab === t ? "bg-gradient-to-r from-zinc-500 to-zinc-600 text-white shadow-lg shadow-zinc-500/20" : "text-gray-400 hover:text-gray-200"}`}>{label}</button>)}</div>
        {busy && <div className="text-center text-sm text-zinc-300 bg-zinc-500/10 border border-zinc-500/20 rounded-xl py-3 animate-pulse">{isPending ? "Confirm in wallet…" : "Processing…"}</div>}
        {tab === "fund" && <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <input value={prov} onChange={e => setProv(e.target.value)} placeholder="Agent address (0x…)" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-zinc-500" />
          {isAddress(prov) && bal !== undefined && <div className="text-xs text-gray-400">Your credit: <span className="text-zinc-300 font-bold">${usd(bal as bigint)}</span></div>}
          <div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-lg">$</span><input value={amt} onChange={e => setAmt(e.target.value)} type="number" placeholder="0.00" className="w-full bg-gray-800 border border-gray-700 rounded-xl pl-8 pr-4 py-3 text-lg font-semibold focus:outline-none focus:border-zinc-500" /></div>
          <button onClick={() => W("topUp", [prov as `0x${string}`], parseEther(amt || "0"))} disabled={!isConnected || busy || !isAddress(prov) || !(Number(amt) > 0)} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-zinc-500 to-zinc-600 text-white hover:opacity-90 disabled:opacity-40">{busy ? "…" : "Top up credit 🤖"}</button>
          <p className="text-[11px] text-gray-600 text-center">Prepay an agent; it draws down credit per task.</p>
        </div>}
        {tab === "provider" && <div className="space-y-4">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 text-center"><div className="text-xs text-gray-400">Your earnings</div><div className="text-3xl font-black text-zinc-300">${usd(earned as bigint)}</div></div>
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-3"><div className="text-xs text-gray-500 uppercase tracking-wider">Charge a user</div>
            <input value={chg.user} onChange={e => setChg(s => ({ ...s, user: e.target.value }))} placeholder="User address (0x…)" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm font-mono focus:outline-none" />
            <div className="flex gap-2"><div className="relative flex-1"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span><input value={chg.amount} onChange={e => setChg(s => ({ ...s, amount: e.target.value }))} type="number" placeholder="amount" className="w-full bg-gray-800 border border-gray-700 rounded-xl pl-7 pr-3 py-2.5 text-sm focus:outline-none" /></div><input value={chg.memo} onChange={e => setChg(s => ({ ...s, memo: e.target.value }))} placeholder="memo" className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none" /></div>
            <button onClick={() => W("charge", [chg.user as `0x${string}`, parseEther(chg.amount || "0"), chg.memo])} disabled={busy || !isAddress(chg.user) || !(Number(chg.amount) > 0)} className="w-full py-2.5 bg-zinc-500 text-white font-bold rounded-xl hover:opacity-90 disabled:opacity-40 text-sm">{busy ? "…" : "Charge"}</button>
            <div className="border-t border-gray-800 pt-3 flex gap-2"><input value={wd} onChange={e => setWd(e.target.value)} placeholder="provider 0x…" className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-xs font-mono focus:outline-none" /><button onClick={() => W("withdrawCredit", [wd as `0x${string}`, earned as bigint])} disabled={busy || !isAddress(wd) || !(earned && (earned as bigint) > 0n)} className="px-4 py-2.5 bg-gray-700 text-gray-200 font-semibold rounded-xl hover:bg-gray-600 disabled:opacity-40 text-sm">Withdraw</button></div>
          </div>
        </div>}
        {tab === "send" && <SendPanel heading="Pay out earnings" color="zinc" />}
      </main>
      <footer className="border-t border-gray-800 py-5 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-zinc-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}