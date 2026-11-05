"use client";
import { useEffect, useState } from "react";
import { MERMAID_TEMPLATES as T, isFresh } from "@/lib/templates";
export default function Diagrams() {
  const [src, setSrc] = useState(T.Flowchart); const [svg, setSvg] = useState(""); const [err, setErr] = useState(""); const [msg, setMsg] = useState("");
  const [doc, setDoc] = useState<{ id: string; version: number; canEdit: boolean } | null>(null); const [remote, setRemote] = useState(0); const [orgs, setOrgs] = useState<{ id: string; name: string }[]>([]); const [prompt, setPrompt] = useState(""); const [busy, setBusy] = useState(false);
  const generate = async () => { setBusy(true); setMsg(""); const r = await fetch("/api/ai/diagram", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) }); const d = await r.json(); if (r.ok) setSrc(d.source); else setMsg(d.error); setBusy(false); };
  useEffect(() => {
    const open = new URLSearchParams(window.location.search).get("open");
    if (isFresh() && !open) { const t = new URLSearchParams(window.location.search).get("template"); if (t && T[t]) setSrc(T[t]); } else fetch(open ? `/api/diagrams/${open}` : "/api/diagrams?type=mermaid").then((r) => r.json()).then((d) => { if (d?.graph?.source) { setSrc(d.graph.source); setDoc({ id: d.id, version: d.version, canEdit: d.canEdit ?? true }); } });
    fetch("/api/orgs").then((r) => (r.ok ? r.json() : [])).then(setOrgs);
  }, []);
  useEffect(() => { if (!doc) return; const es = new EventSource(`/api/diagrams/${doc.id}/events`); es.onmessage = (e) => setRemote(JSON.parse(e.data).version); return () => es.close(); }, [doc?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const stale = !!doc && remote > doc.version;
  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({ startOnLoad: false, securityLevel: "strict" });
        setSvg((await mermaid.render("m" + Date.now(), src)).svg); setErr("");
      } catch { setErr("This diagram has a syntax error. Check the source and try again."); }
    }, 300);
    return () => clearTimeout(t);
  }, [src]);
  const H = { "Content-Type": "application/json" };
  const save = async () => {
    if (doc) { const r = await fetch(`/api/diagrams/${doc.id}`, { method: "PUT", headers: H, body: JSON.stringify({ baseVersion: doc.version, graph: { source: src } }) }); const d = await r.json(); if (r.ok) { setDoc({ ...doc, version: d.version }); setMsg("Saved."); } else setMsg(d.error ?? "Save failed."); return; }
    const r = await fetch(`/api/diagrams?type=mermaid${isFresh() ? "&new=1" : ""}`, { method: "PUT", headers: H, body: JSON.stringify({ source: src }) });
    if (r.ok) { const d = await r.json(); setDoc({ id: d.id, version: d.version, canEdit: true }); setMsg("Saved."); } else setMsg("Save failed.");
  };
  const reload = async () => { if (!doc) return; const d = await (await fetch(`/api/diagrams/${doc.id}`)).json(); setSrc(d.graph.source); setDoc({ id: d.id, version: d.version, canEdit: d.canEdit }); setMsg(""); };
  const shareWith = async (orgId: string) => { if (!doc) return; const r = await fetch(`/api/diagrams/${doc.id}/share`, { method: "POST", headers: H, body: JSON.stringify({ orgId: orgId || null }) }); setMsg(r.ok ? (orgId ? "Shared with your team." : "Sharing stopped.") : (await r.json()).error); };
  const download = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })); a.download = "diagram.svg"; a.click(); };
  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-2xl font-bold text-ink">Diagram studio</h1>
        <div className="flex items-center gap-2"><span aria-live="polite" className="text-sm text-slate-500">{msg}</span>
          <select aria-label="Template" onChange={(e) => setSrc(T[e.target.value])} defaultValue="" className="rounded-lg border px-3 py-2 text-sm"><option value="" disabled>Load template…</option>{Object.keys(T).map((k) => <option key={k}>{k}</option>)}</select>
          {doc && orgs.length > 0 && <select aria-label="Share with team" defaultValue="" onChange={(e) => shareWith(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option value="">Not shared</option>{orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>}
          <button onClick={download} disabled={!svg || !!err} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50">Export SVG</button>
          <button onClick={save} disabled={doc?.canEdit === false} className="rounded-lg bg-brand px-4 py-2 text-sm text-white disabled:opacity-50">Save</button></div></div>
      {stale && <div role="alert" className="flex items-center justify-between rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Someone else updated this diagram. <button onClick={reload} className="font-medium underline">Reload</button></div>}
      {doc?.canEdit === false && <p className="text-sm text-slate-500">You have view-only access to this diagram.</p>}
      <div className="flex gap-2"><input aria-label="Describe a diagram" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Describe a system, e.g. login flow with email verification" className="flex-1 rounded-lg border bg-white px-3 py-2 text-sm" /><button onClick={generate} disabled={busy || prompt.trim().length < 5} className="rounded-lg bg-brand px-4 py-2 text-sm text-white disabled:opacity-50">{busy ? "Generating…" : "Generate with AI"}</button></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <textarea readOnly={doc?.canEdit === false} aria-label="Mermaid source" value={src} onChange={(e) => setSrc(e.target.value)} spellCheck={false} className="h-[520px] rounded-xl border bg-white p-4 font-mono text-sm" />
        <div className="h-[520px] overflow-auto rounded-xl border bg-white p-4">
          {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
          {svg && <div className={err ? "opacity-40" : ""} dangerouslySetInnerHTML={{ __html: svg }} />}</div>
      </div>
    </div>
  );
}
