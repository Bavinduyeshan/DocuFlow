"use client";
import { useEffect, useState } from "react";
import { isFresh } from "./templates";
type Doc = { id: string; version: number; canEdit: boolean };
const H = { "Content-Type": "application/json" };
/** Shared-document behaviour for any saved diagram type: versioned saves, live updates, sharing. */
export function useCollab(type: string, onLoad: (graph: any) => void) { // eslint-disable-line @typescript-eslint/no-explicit-any
  const [doc, setDoc] = useState<Doc | null>(null); const [remote, setRemote] = useState(0); const [msg, setMsg] = useState("");
  const [orgs, setOrgs] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    const open = new URLSearchParams(window.location.search).get("open");
    if (isFresh() && !open) { /* blank slate: the page applies its own template */ } else fetch(open ? `/api/diagrams/${open}` : `/api/diagrams?type=${type}`).then((r) => r.json()).then((d) => { if (d?.graph) { onLoad(d.graph); setDoc({ id: d.id, version: d.version, canEdit: d.canEdit ?? true }); } });
    fetch("/api/orgs").then((r) => (r.ok ? r.json() : [])).then(setOrgs);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!doc) return; const es = new EventSource(`/api/diagrams/${doc.id}/events`); es.onmessage = (e) => setRemote(JSON.parse(e.data).version); return () => es.close(); }, [doc?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  async function save(graph: unknown) {
    if (doc) {
      const r = await fetch(`/api/diagrams/${doc.id}`, { method: "PUT", headers: H, body: JSON.stringify({ baseVersion: doc.version, graph }) }); const d = await r.json();
      if (r.ok) { setDoc({ ...doc, version: d.version }); setMsg(`Saved as version ${d.version}.`); } else setMsg(d.error ?? "Save failed.");
      return;
    }
    const r = await fetch(`/api/diagrams?type=${type}${isFresh() ? "&new=1" : ""}`, { method: "PUT", headers: H, body: JSON.stringify(graph) });
    if (r.ok) { const d = await r.json(); setDoc({ id: d.id, version: d.version, canEdit: true }); setMsg(`Saved as version ${d.version}.`); } else setMsg("Save failed. Check the names and ports.");
  }
  async function reload() { if (!doc) return; const d = await (await fetch(`/api/diagrams/${doc.id}`)).json(); onLoad(d.graph); setDoc({ id: d.id, version: d.version, canEdit: d.canEdit }); setMsg(""); }
  async function shareWith(orgId: string) { if (!doc) return; const r = await fetch(`/api/diagrams/${doc.id}/share`, { method: "POST", headers: H, body: JSON.stringify({ orgId: orgId || null }) }); setMsg(r.ok ? (orgId ? "Shared with your team." : "Sharing stopped.") : (await r.json()).error); }
  return { doc, stale: !!doc && remote > doc.version, msg, orgs, save, reload, shareWith };
}
export type Collab = ReturnType<typeof useCollab>;
