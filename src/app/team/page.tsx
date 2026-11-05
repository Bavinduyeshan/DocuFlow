"use client";
import { useCallback, useEffect, useState } from "react";
type Ev = { at: string; action: string; actor: string | null }; type Shared = { id: string; type: string; owner: string };
type Org = { id: string; name: string; role: string }; type Member = { id: string; name: string; email: string; role: string };
const post = (url: string, body: unknown) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
export default function Team() {
  const [orgs, setOrgs] = useState<Org[]>([]); const [sel, setSel] = useState(""); const [members, setMembers] = useState<Member[]>([]); const [msg, setMsg] = useState(""); const [audit, setAudit] = useState<Ev[]>([]); const [shared, setShared] = useState<Shared[]>([]);
  const org = orgs.find((o) => o.id === sel); const manage = org?.role === "owner" || org?.role === "admin";
  const loadOrgs = useCallback(async () => { const o: Org[] = await (await fetch("/api/orgs")).json(); setOrgs(o); setSel((s) => s || o[0]?.id || ""); }, []);
  const loadMembers = useCallback(async () => { if (sel) setMembers(await (await fetch(`/api/orgs/${sel}/members`)).json()); }, [sel]);
  useEffect(() => { loadOrgs(); }, [loadOrgs]);
  useEffect(() => { if (!sel) return; fetch(`/api/orgs/${sel}/diagrams`).then((r) => (r.ok ? r.json() : [])).then(setShared); if (manage) fetch(`/api/orgs/${sel}/audit`).then((r) => (r.ok ? r.json() : [])).then(setAudit); else setAudit([]); }, [sel, manage]); useEffect(() => { loadMembers(); }, [loadMembers]);
  async function create(e: React.FormEvent<HTMLFormElement>) { e.preventDefault(); const f = e.currentTarget; const r = await post("/api/orgs", { name: new FormData(f).get("name") }); const d = await r.json(); if (r.ok) { f.reset(); setSel(d.id); await loadOrgs(); } else setMsg(d.error); }
  async function invite(e: React.FormEvent<HTMLFormElement>) { e.preventDefault(); const f = e.currentTarget; const r = await post(`/api/orgs/${sel}/invites`, Object.fromEntries(new FormData(f))); setMsg(r.ok ? "Invitation sent. It is valid for 7 days." : (await r.json()).error); if (r.ok) f.reset(); }
  async function remove(id: string) { const r = await fetch(`/api/orgs/${sel}/members?userId=${id}`, { method: "DELETE" }); if (!r.ok) setMsg((await r.json()).error); loadMembers(); }
  const inp = "rounded-lg border px-3 py-2 text-sm";
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-bold text-ink">Team</h1>
      <form onSubmit={create} className="flex gap-2"><input name="name" required placeholder="New team name" aria-label="Team name" className={`${inp} flex-1`} /><button className="rounded-lg bg-brand px-4 py-2 text-sm text-white">Create team</button></form>
      {msg && <p role="status" className="text-sm text-slate-600">{msg}</p>}
      {orgs.length > 0 && <select aria-label="Team" value={sel} onChange={(e) => setSel(e.target.value)} className={inp}>{orgs.map((o) => <option key={o.id} value={o.id}>{o.name} ({o.role})</option>)}</select>}
      {org && (<section className="rounded-xl border bg-white">
        <h2 className="border-b p-4 font-semibold text-ink">Members ({members.length})</h2>
        {members.map((m) => (<div key={m.id} className="flex items-center gap-3 border-b p-4 last:border-0"><div className="flex-1"><div className="font-medium">{m.name}</div><div className="text-xs text-slate-500">{m.email}</div></div><span className="text-sm capitalize">{m.role}</span>
          {m.role !== "owner" && (manage || m.email === "") && <button onClick={() => remove(m.id)} className="text-sm text-slate-500 hover:text-red-600">Remove</button>}</div>))}
        {manage && <form onSubmit={invite} className="flex flex-wrap gap-2 border-t p-4"><input name="email" type="email" required placeholder="teammate@company.com" aria-label="Email" className={`${inp} flex-1`} />
          <select name="role" aria-label="Role" defaultValue="editor" className={inp}>{["admin", "editor", "commenter", "viewer"].map((r) => <option key={r}>{r}</option>)}</select><button className="rounded-lg border px-4 py-2 text-sm">Invite</button></form>}
      </section>)}
      {org && (<section className="rounded-xl border bg-white"><h2 className="border-b p-4 font-semibold text-ink">Shared diagrams</h2>
        {shared.length === 0 && <p className="p-4 text-sm text-slate-500">Nothing is shared with this team yet. Open a diagram and choose Share with team.</p>}
        {shared.map((d) => <a key={d.id} href={`${({ erd: "/erd", architecture: "/engineering" } as Record<string, string>)[d.type] ?? "/diagrams"}?open=${d.id}`} className="flex justify-between border-b p-4 text-sm last:border-0 hover:bg-slate-50"><span>{d.type} diagram</span><span className="text-slate-500">by {d.owner}</span></a>)}</section>)}
      {org && manage && (<section className="rounded-xl border bg-white"><h2 className="border-b p-4 font-semibold text-ink">Activity</h2>
        {audit.length === 0 && <p className="p-4 text-sm text-slate-500">No activity yet.</p>}
        {audit.map((e, i) => <div key={i} className="flex justify-between border-b p-3 text-sm last:border-0"><span>{e.actor ?? "Someone"} · {e.action}</span><span className="text-slate-500">{new Date(e.at).toLocaleString()}</span></div>)}</section>)}
    </div>
  );
}
