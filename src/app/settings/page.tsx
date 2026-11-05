"use client";
import { useEffect, useState } from "react";
type A = { name: string; email: string; plan: string; verified: boolean; has_password: boolean };
const send = (url: string, method: string, body: unknown) => fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
export default function Settings() {
  const [a, setA] = useState<A | null>(null); const [msg, setMsg] = useState<Record<string, string>>({});
  useEffect(() => { fetch("/api/account").then((r) => r.json()).then(setA); }, []);
  const say = (k: string, v: string) => setMsg((m) => ({ ...m, [k]: v }));
  const fd = (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)); };
  if (!a) return <p className="text-slate-500">Loading…</p>;
  const inp = "mt-1 w-full rounded-lg border px-3 py-2 text-sm"; const btn = "rounded-lg border px-4 py-2 text-sm";
  return (
    <div className="mx-auto max-w-xl space-y-6"><h1 className="text-3xl font-bold text-ink">Settings</h1>
      <form onSubmit={async (e) => { const r = await send("/api/account", "PATCH", fd(e)); say("name", r.ok ? "Name updated." : (await r.json()).error); }} className="space-y-3 rounded-xl border bg-white p-5">
        <h2 className="font-semibold text-ink">Profile</h2><p className="text-sm text-slate-500">{a.email} · {a.verified ? "verified" : "not verified"} · {a.plan} plan</p>
        <label className="block text-sm">Name<input name="name" defaultValue={a.name} required maxLength={80} className={inp} /></label><button className={btn}>Save name</button><p role="status" className="text-sm text-slate-600">{msg.name}</p></form>
      <form onSubmit={async (e) => { const f = e.currentTarget; const r = await send("/api/account/password", "POST", fd(e)); say("pw", r.ok ? "Password changed. Other devices were signed out." : (await r.json()).error); if (r.ok) f.reset(); }} className="space-y-3 rounded-xl border bg-white p-5">
        <h2 className="font-semibold text-ink">Password</h2>
        {a.has_password && <label className="block text-sm">Current password<input name="current" type="password" autoComplete="current-password" required className={inp} /></label>}
        <label className="block text-sm">New password<input name="next" type="password" autoComplete="new-password" minLength={10} required className={inp} /></label><button className={btn}>Change password</button><p role="status" className="text-sm text-slate-600">{msg.pw}</p></form>
      <form onSubmit={async (e) => { if (!confirm("Delete your account and all its data? This can not be undone.")) { e.preventDefault(); return; } const r = await send("/api/account", "DELETE", fd(e)); if (r.ok) window.location.href = "/welcome"; else say("del", (await r.json()).error); }} className="space-y-3 rounded-xl border border-red-200 bg-white p-5">
        <h2 className="font-semibold text-red-700">Delete account</h2><p className="text-sm text-slate-600">Permanently deletes your profile, projects, diagrams and converted files.</p>
        {a.has_password ? <label className="block text-sm">Password<input name="password" type="password" required className={inp} /></label> : <label className="block text-sm">Type your email to confirm<input name="confirmEmail" required className={inp} /></label>}
        <button className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-700">Delete my account</button><p role="alert" className="text-sm text-red-600">{msg.del}</p></form></div>
  );
}
