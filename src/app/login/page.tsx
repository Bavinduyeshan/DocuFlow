"use client";
import { useState } from "react";
import {
  ArrowRight,
  FileText,
  Layers2,
  Loader2,
  LockKeyhole,
  Sparkles,
} from "lucide-react";
import Brand from "@/components/Brand";
export default function Login() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const body = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (response.ok) window.location.href = "/";
      else {
        const data = await response.json();
        setError(data.error ?? "Something went wrong. Please try again.");
      }
    } catch {
      setError(
        "We couldn’t connect. Please check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-screen">
      <aside className="auth-story">
        <Brand />
        <div className="auth-story-main">
          <span className="hero-label">
            <Sparkles size={14} /> A LITTLE LESS BUSYWORK.
          </span>
          <h2>
            More room for
            <br />
            your next
            <br />
            great idea.
          </h2>
          <p>
            Write, convert, and connect the dots. One thoughtful workspace for
            everything you’re working on.
          </p>
          <div className="auth-story-art" aria-hidden="true">
            <div className="document-illustration">
              <div className="illustration-orbit" />
              <div className="illustrated-page back-page">
                <span />
                <i />
                <i />
                <i />
              </div>
              <div className="illustrated-page front-page">
                <span className="illustrated-file-icon">
                  <FileText size={28} />
                </span>
                <strong>A fresh perspective.</strong>
                <i />
                <i />
                <i className="short-line" />
              </div>
              <div className="floating-format format-docx">IDEAS</div>
              <div className="floating-format format-pdf">POSSIBILITIES</div>
            </div>
          </div>
        </div>
        <div className="auth-story-foot">
          <Layers2 size={13} /> Documents. Diagrams. Everything in flow.
        </div>
      </aside>
      <section className="auth-form-side">
        <div className="auth-form-inner">
          <div className="auth-mobile-brand">
            <Brand />
          </div>
          <span className="studio-eyebrow">YOUR WORKSPACE IS WAITING</span>
          <h1>
            {mode === "login" ? "Welcome back." : "A fresh start awaits."}
          </h1>
          <p>
            {mode === "login"
              ? "Good to have you here. Let’s pick up where you left off."
              : "Create an account and give your next idea a little room to grow."}
          </p>
          <form onSubmit={submit} className="mt-7 space-y-5">
            {mode === "register" && (
              <label>
                Your name
                <input
                  name="name"
                  required
                  autoComplete="name"
                  placeholder="Alex Morgan"
                  className="auth-input"
                />
              </label>
            )}
            <label>
              Email address
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@company.com"
                className="auth-input"
              />
            </label>
            <label>
              <span className="flex justify-between gap-3">
                Password
                {mode === "login" && (
                  <a href="/forgot" className="text-brand">
                    Forgot password?
                  </a>
                )}
              </span>
              <input
                name="password"
                type="password"
                required
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                placeholder="Enter your password"
                className="auth-input"
              />
            </label>
            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-xs leading-6 text-red-700"
              >
                {error}
              </p>
            )}
            <button disabled={busy} className="button-primary w-full">
              {busy ? <Loader2 size={15} className="animate-spin" /> : null}
              {busy
                ? "One moment…"
                : mode === "login"
                  ? "Sign in to your workspace"
                  : "Create your account"}
              <ArrowRight size={15} />
            </button>
          </form>
          {mode === "login" && (
            <>
              <div className="auth-form-divider">OR CONTINUE WITH</div>
              <a href="/api/auth/sso/start" className="button-secondary w-full">
                <LockKeyhole size={14} /> Single sign-on
              </a>
            </>
          )}
          <p className="mt-7 text-center text-xs text-slate-500">
            {mode === "login" ? "New around here?" : "Already have an account?"}{" "}
            <button
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
              className="ml-1 font-medium text-brand"
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </p>
          <div className="auth-note">
            Your ideas deserve a place of their own.
            <br />
            Welcome to DocuFlow.
          </div>
        </div>
      </section>
    </div>
  );
}
