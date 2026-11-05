"use client";
import { useState } from "react";
export default function Join() {
  const [msg, setMsg] = useState("");
  async function join() {
    const token = new URLSearchParams(window.location.search).get("token") ?? "";
    const r = await fetch("/api/invites/accept", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
    if (r.ok) window.location.href = "/team"; else setMsg((await r.json()).error);
  }
  return (<div className="mx-auto mt-24 max-w-sm rounded-2xl border bg-white p-8 text-center"><h1 className="text-2xl font-bold text-ink">Join team</h1>
    <button onClick={join} className="mt-6 w-full rounded-lg bg-brand py-2.5 font-medium text-white">Accept invitation</button>{msg && <p role="alert" className="mt-4 text-sm text-red-600">{msg}</p>}</div>);
}
