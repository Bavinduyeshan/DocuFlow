"use client";
import { useCollab } from "@/lib/useCollab";
import { CollabBar, CollabAlerts } from "@/components/CollabBar";
import { useEffect, useMemo, useRef, useState } from "react";
import { validate } from "@/lib/architecture";
type Kind = "gateway" | "service" | "database" | "broker";
type Node = { id: string; name: string; kind: Kind; port?: number; x: number; y: number };
type Edge = { from: string; to: string; protocol: "REST" | "gRPC" | "Kafka" | "SQL" };
const seed: { nodes: Node[]; edges: Edge[] } = {
  nodes: [
    { id: "gw", name: "API Gateway", kind: "gateway", port: 8080, x: 300, y: 30 },
    { id: "pat", name: "Patient Service", kind: "service", port: 8081, x: 100, y: 190 },
    { id: "doc", name: "Doctor Service", kind: "service", port: 8082, x: 340, y: 190 },
    { id: "apt", name: "Appointment Service", kind: "service", port: 8083, x: 580, y: 190 },
    { id: "db", name: "PostgreSQL", kind: "database", port: 5432, x: 340, y: 350 },
  ],
  edges: [
    { from: "gw", to: "pat", protocol: "REST" }, { from: "gw", to: "doc", protocol: "REST" }, { from: "gw", to: "apt", protocol: "REST" },
    { from: "apt", to: "doc", protocol: "gRPC" }, { from: "pat", to: "db", protocol: "SQL" }, { from: "doc", to: "db", protocol: "SQL" },
  ],
};
const color: Record<Kind, string> = { gateway: "border-brand bg-indigo-50", service: "border-slate-300 bg-white", database: "border-sky-400 bg-sky-50", broker: "border-amber-400 bg-amber-50" };
export default function Engineering() {
  const [g, setG] = useState(seed); const [sel, setSel] = useState<string | null>("apt");
  const [msg, setMsg] = useState(""); const drag = useRef<{ id: string; dx: number; dy: number } | null>(null);
  const collab = useCollab("architecture", (gr) => gr?.nodes && setG(gr));
  const issues = useMemo(() => validate(g.nodes, g.edges), [g]);
  const node = g.nodes.find((n) => n.id === sel);
  const at = (id: string) => g.nodes.find((n) => n.id === id);
  const save = () => collab.save(g);
  const add = (kind: Kind) => { const id = `n${Date.now()}`; setG((s) => ({ ...s, nodes: [...s.nodes, { id, name: `New ${kind}`, kind, x: 40, y: 40 }] })); setSel(id); };
  const connect = (to: string, protocol: Edge["protocol"]) => { if (!sel || !to || sel === to) return; setG((s) => s.edges.some((e) => e.from === sel && e.to === to) ? s : { ...s, edges: [...s.edges, { from: sel, to, protocol }] }); };
  const unlink = (i: number) => setG((s) => ({ ...s, edges: s.edges.filter((_, k) => k !== i) }));
  const patch = (p: Partial<Node>) => setG((s) => ({ ...s, nodes: s.nodes.map((n) => n.id === sel ? { ...n, ...p } : n) }));
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-ink">Hospital Management System</h1>
        <div className="flex items-center gap-2"><CollabBar collab={collab} />
          <button onClick={save} disabled={collab.doc?.canEdit === false} className="rounded-lg bg-brand px-4 py-2 text-sm text-white disabled:opacity-50">Save diagram</button></div>
      </div>
      <CollabAlerts collab={collab} />
      <div className="grid gap-4 lg:grid-cols-[200px_1fr_280px]">
        <div className="space-y-2 rounded-xl border bg-white p-3"><p className="text-sm font-semibold text-ink">Add component</p>
          {(["gateway","service","database","broker"] as Kind[]).map((k) => <button key={k} onClick={() => add(k)} className="block w-full rounded-lg border px-3 py-2 text-left text-sm capitalize hover:border-brand">{k}</button>)}</div>
        <div className="relative h-[480px] overflow-auto rounded-xl border bg-white" onPointerMove={(e) => { const d = drag.current; if (!d) return; const r = e.currentTarget.getBoundingClientRect(); setG((s) => ({ ...s, nodes: s.nodes.map((n) => n.id === d.id ? { ...n, x: Math.max(0, e.clientX - r.left + e.currentTarget.scrollLeft - d.dx), y: Math.max(0, e.clientY - r.top + e.currentTarget.scrollTop - d.dy) } : n) })); }} onPointerUp={() => (drag.current = null)}>
          <svg className="pointer-events-none absolute inset-0 h-full w-full">
            {g.edges.map((e, i) => { const a = at(e.from), b = at(e.to); if (!a || !b) return null; return (<g key={i}><line x1={a.x + 80} y1={a.y + 30} x2={b.x + 80} y2={b.y + 30} stroke="#6366f1" strokeWidth="2" strokeDasharray={e.protocol === "gRPC" ? "6 4" : undefined} /><text x={(a.x + b.x) / 2 + 84} y={(a.y + b.y) / 2 + 30} fontSize="11" fill="#475569">{e.protocol}</text></g>); })}
          </svg>
          {g.nodes.map((n) => (
            <div key={n.id} tabIndex={0} onClick={() => setSel(n.id)} onPointerDown={(e) => { drag.current = { id: n.id, dx: e.nativeEvent.offsetX, dy: e.nativeEvent.offsetY }; setSel(n.id); }}
              className={`absolute w-40 cursor-grab select-none rounded-lg border-2 p-3 text-sm shadow-sm ${color[n.kind]} ${sel === n.id ? "ring-2 ring-brand" : ""}`} style={{ left: n.x, top: n.y }}>
              <div className="font-semibold text-ink">{n.name}</div><div className="text-xs text-slate-500">{n.port ? `:${n.port}` : n.kind}</div></div>))}
        </div>
        <div className="space-y-3 rounded-xl border bg-white p-4">
          <p className="text-sm font-semibold text-ink">Inspector</p>
          {node ? (<><label className="block text-sm">Name<input value={node.name} onChange={(e) => patch({ name: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
            <label className="block text-sm">Port<input type="number" value={node.port ?? ""} onChange={(e) => patch({ port: e.target.value ? Number(e.target.value) : undefined })} className="mt-1 w-full rounded-lg border px-3 py-2" /></label></>) : <p className="text-sm text-slate-500">Select a component to edit it.</p>}
          {node && (<div className="space-y-2 text-sm"><p className="font-semibold text-ink">Connections</p>
            {g.edges.map((e, i) => e.from === sel && <div key={i} className="flex items-center justify-between rounded-lg border px-2 py-1"><span>{at(e.to)?.name ?? e.to} · {e.protocol}</span><button aria-label="Remove connection" onClick={() => unlink(i)}>✕</button></div>)}
            <select aria-label="Connect to" defaultValue="" onChange={(e) => { const [t, p] = e.target.value.split("|"); connect(t, p as Edge["protocol"]); e.target.value = ""; }} className="w-full rounded-lg border px-2 py-2">
              <option value="">Connect to…</option>
              {g.nodes.filter((n) => n.id !== sel).flatMap((n) => (["REST","gRPC","Kafka","SQL"] as const).map((p) => <option key={n.id + p} value={`${n.id}|${p}`}>{n.name} via {p}</option>))}
            </select></div>)}
          <div className={`rounded-lg p-3 text-sm ${issues.length ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-800"}`}>
            {issues.length ? issues.map((i) => <p key={i}>{i}</p>) : "Architecture valid. No cycles or dangling connections."}</div>
        </div>
      </div>
    </div>
  );
}
