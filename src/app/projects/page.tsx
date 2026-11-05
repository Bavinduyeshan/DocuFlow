"use client";
import { useCallback, useEffect, useState } from "react";
type P = { id: string; name: string; kind: string; updated_at: string };
const H = { "Content-Type": "application/json" };
export default function Projects() {
  const [items, setItems] = useState<P[]>([]); const [q, setQ] = useState(""); const [trash, setTrash] = useState(false); const [msg, setMsg] = useState(""); const [editing, setEditing] = useState<string | null>(null);
  const load = useCallback(async () => { const r = await fetch(`/api/projects?trash=${trash ? 1 : 0}&q=${encodeURIComponent(q)}`); if (r.ok) setItems(await r.json()); }, [q, trash]);
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [load]);
  async function create(e: React.FormEvent<HTMLFormElement>) { e.preventDefault(); const f = e.currentTarget; const r = await fetch("/api/projects", { method: "POST", headers: H, body: JSON.stringify(Object.fromEntries(new FormData(f))) }); if (r.ok) { f.reset(); setMsg(""); load(); } else setMsg((await r.json()).error); }
  async function patch(id: string, body: object) { const r = await fetch(`/api/projects/${id}`, { method: "PATCH", headers: H, body: JSON.stringify(body) }); if (!r.ok) setMsg((await r.json()).error); setEditing(null); load(); }
  async function forever(id: string) { const r = await fetch(`/api/projects/${id}`, { method: "DELETE" }); if (!r.ok) setMsg((await r.json()).error); load(); }
  const inp = "rounded-lg border px-3 py-2 text-sm";
  return (
    <div className="mx-auto max-w-3xl space-y-5"><h1 className="text-3xl font-bold text-ink">Projects</h1>
      <form onSubmit={create} className="flex gap-2"><input name="name" required maxLength={100} placeholder="New project name" aria-label="Project name" className={`${inp} flex-1`} />
        <select name="kind" aria-label="Kind" className={inp}>{["document", "diagram", "architecture", "other"].map((k) => <option key={k}>{k}</option>)}</select><button className="rounded-lg bg-brand px-4 py-2 text-sm text-white">Create</button></form>
      <div className="flex gap-2"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search projects" aria-label="Search projects" className={`${inp} flex-1`} />
        <button onClick={() => setTrash(!trash)} className="rounded-lg border px-4 py-2 text-sm">{trash ? "Back to projects" : "Trash"}</button></div>
      {msg && <p role="alert" className="text-sm text-red-600">{msg}</p>}
      <section className="rounded-xl border bg-white">
        {items.length === 0 && <p className="p-6 text-sm text-slate-500">{trash ? "The trash is empty." : q ? "No projects match your search." : "No projects yet. Create one above."}</p>}
        {items.map((p) => (<div key={p.id} className="flex items-center gap-3 border-b p-4 last:border-0">
          {editing === p.id ? <input autoFocus defaultValue={p.name} aria-label="Rename project" onBlur={(e) => patch(p.id, { name: e.target.value })} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} className={`${inp} flex-1`} />
            : <div className="flex-1"><div className="font-medium">{p.name}</div><div className="text-xs text-slate-500">{p.kind} · updated {new Date(p.updated_at).toLocaleDateString()}</div></div>}
          {trash ? (<><button onClick={() => patch(p.id, { trashed: false })} className="text-sm text-brand">Restore</button><button onClick={() => forever(p.id)} className="text-sm text-red-600">Delete forever</button></>)
            : (<><button onClick={() => setEditing(p.id)} className="text-sm text-slate-600">Rename</button><button onClick={() => patch(p.id, { trashed: true })} className="text-sm text-slate-500 hover:text-red-600">Move to trash</button></>)}</div>))}
      </section></div>
  );
}
