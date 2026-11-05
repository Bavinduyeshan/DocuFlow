"use client";
import { useEffect, useState } from "react";
type B = { plan: string; conversions: number; ai: number; limits: { conversions: number; ai: number }; plans: Record<string, { label: string; price: number; conversions: number; ai: number }>; paymentsConnected: boolean };
const Bar = ({ label, used, max }: { label: string; used: number; max: number }) => (<div><div className="flex justify-between text-sm"><span>{label}</span><span>{used} / {max}</span></div><div className="mt-1 h-2 rounded bg-slate-100"><div className="h-full rounded bg-brand" style={{ width: `${Math.min(100, (used / max) * 100)}%` }} /></div></div>);
export default function Billing() {
  const [b, setB] = useState<B | null>(null);
  useEffect(() => { fetch("/api/billing").then((r) => r.json()).then(setB); }, []);
  if (!b) return <p className="text-slate-500">Loading…</p>;
  return (
    <div className="mx-auto max-w-4xl space-y-6"><h1 className="text-3xl font-bold text-ink">Plan and usage</h1>
      <section className="space-y-4 rounded-xl border bg-white p-6"><p className="font-semibold text-ink">Current plan: {b.plans[b.plan].label}</p>
        <Bar label="Conversions this month" used={b.conversions} max={b.limits.conversions} /><Bar label="AI requests this month" used={b.ai} max={b.limits.ai} /></section>
      <div className="grid gap-4 md:grid-cols-3">{Object.entries(b.plans).map(([id, p]) => (<div key={id} className={`rounded-xl border bg-white p-5 ${id === b.plan ? "border-brand ring-2 ring-brand" : ""}`}>
        <h2 className="font-semibold text-ink">{p.label}</h2><p className="text-3xl font-bold text-ink">${p.price}<span className="text-sm font-normal text-slate-500"> / month</span></p>
        <p className="mt-2 text-sm text-slate-600">{p.conversions} conversions, {p.ai} AI requests</p>
        <button disabled={id === b.plan || id === "free" || !b.paymentsConnected} onClick={async () => { const r = await fetch("/api/billing/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan: id }) }); const d = await r.json(); if (r.ok) window.location.href = d.url; else alert(d.error); }} className="mt-4 w-full rounded-lg border py-2 text-sm disabled:text-slate-400">{id === b.plan ? "Current plan" : "Upgrade"}</button></div>))}</div>
      {!b.paymentsConnected && <p className="text-sm text-amber-700">Online payments are not connected yet, so plans can not be purchased. Limits above are enforced.</p>}
    </div>
  );
}
