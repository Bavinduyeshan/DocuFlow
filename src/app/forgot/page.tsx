"use client";
import { useState } from "react";
export default function Forgot() {
  const [done, setDone] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await fetch("/api/auth/forgot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))) });
    setDone(true);
  }
  return (<div className="mx-auto mt-24 max-w-sm rounded-2xl border bg-white p-8"><h1 className="text-2xl font-bold text-ink">Reset your password</h1>
    {done ? <p className="mt-4 text-sm text-slate-600">If an account exists for that email, a reset link is on its way. It expires in 1 hour.</p> :
      <form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-sm">Email<input name="email" type="email" required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        <button className="w-full rounded-lg bg-brand py-2.5 font-medium text-white">Send reset link</button></form>}
    <a href="/login" className="mt-4 block text-sm text-brand">Back to sign in</a></div>);
}
