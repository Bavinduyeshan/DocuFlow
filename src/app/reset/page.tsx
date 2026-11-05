"use client";
import { useState } from "react";
export default function Reset() {
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const token = new URLSearchParams(window.location.search).get("token") ?? "";
    const res = await fetch("/api/auth/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password: new FormData(e.currentTarget).get("password") }) });
    if (res.ok) window.location.href = "/login"; else setError((await res.json()).error ?? "Something went wrong.");
  }
  return (<div className="mx-auto mt-24 max-w-sm rounded-2xl border bg-white p-8"><h1 className="text-2xl font-bold text-ink">Choose a new password</h1>
    <form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-sm">New password<input name="password" type="password" required minLength={10} autoComplete="new-password" className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}<button className="w-full rounded-lg bg-brand py-2.5 font-medium text-white">Update password</button></form></div>);
}
