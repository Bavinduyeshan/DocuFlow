// Full-stack smoke test: real Postgres, real `next start`, real worker, plain HTTP. Run: npm run build && npm run e2e
import EmbeddedPostgres from "embedded-postgres";
import pg from "pg";
import { spawn } from "node:child_process";
import { readFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const PORT = 3199, BASE = `http://localhost:${PORT}`, DBURL = "postgres://test:test@localhost:54330/e2e";
const pgd = new EmbeddedPostgres({ databaseDir: mkdtempSync(path.join(tmpdir(), "e2e-pg-")), user: "test", password: "test", port: 54330, persistent: false });
await pgd.initialise(); await pgd.start(); await pgd.createDatabase("e2e");
const c = new pg.Client({ connectionString: DBURL }); await c.connect();
for (const f of ["schema", "002_storage", "003_auth", "004_rate_limit", "005_email_ai", "006_teams_billing", "007_collab_sso_pay", "008_projects_account", "009_documents"]) await c.query(readFileSync(`db/${f}.sql`, "utf8"));
await c.end();
const env = { ...process.env, DATABASE_URL: DBURL, STORAGE_DIR: mkdtempSync(path.join(tmpdir(), "e2e-st-")), APP_URL: BASE, NODE_ENV: "production", PORT: String(PORT) };
for (const k of ["GEMINI_API_KEY", "OIDC_ISSUER", "STRIPE_SECRET_KEY", "GMAIL_USER"]) delete env[k];
const logs = []; const procs = [spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { env }), spawn("node", ["scripts/worker.mjs"], { env })];
procs.forEach((p, i) => { p.stdout.on("data", (d) => logs.push(`[${i ? "worker" : "next"}] ${d}`)); p.stderr.on("data", (d) => logs.push(`[${i ? "worker" : "next"}!] ${d}`)); });
let pass = 0, fail = 0; const check = (name, ok, detail = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "  -> " + detail}`); };
const jar = new Map();
async function call(p, { method = "GET", json, form, headers = {}, cookies = true } = {}) {
  const h = { ...headers }; if (cookies && jar.size) h.cookie = [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
  if (json) h["content-type"] = "application/json";
  const res = await fetch(BASE + p, { method, headers: h, body: json ? JSON.stringify(json) : form, redirect: "manual" });
  for (const s of res.headers.getSetCookie()) { const [kv] = s.split(";"); const i = kv.indexOf("="); const k = kv.slice(0, i), v = kv.slice(i + 1); if (!v || /max-age=0|expires=thu, 01 jan 1970/i.test(s)) jar.delete(k); else jar.set(k, v); }
  return res;
}
const wait = async (fn, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { const r = await fn(); if (r) return r; await new Promise((r) => setTimeout(r, 500)); } return null; };
const upload = (name, body, target) => { const f = new FormData(); f.append("file", new File([body], name)); f.append("target", target); return call("/api/conversions", { method: "POST", form: f }); };
try {
  check("server starts", !!(await wait(() => fetch(BASE + "/welcome").then((r) => r.ok).catch(() => false), 90000)));
  // --- public pages, redirects, headers
  let r = await call("/", { cookies: false }); check("/ redirects anonymous users to /login", r.status === 307 && r.headers.get("location").endsWith("/login"), r.status);
  for (const p of ["/login", "/welcome", "/forgot", "/reset"]) { r = await call(p, { cookies: false }); check(`${p} renders publicly`, r.status === 200, r.status); }
  r = await call("/welcome", { cookies: false }); const h = r.headers;
  check("security headers present", h.get("x-content-type-options") === "nosniff" && h.get("x-frame-options") === "DENY" && !h.get("x-powered-by"), [...h.keys()].join(","));
  for (const p of ["/api/conversions", "/api/diagrams", "/api/orgs", "/api/billing"]) { r = await call(p, { cookies: false }); check(`${p} is 401 when signed out`, r.status === 401, r.status); }
  // --- auth
  r = await call("/api/auth/register", { method: "POST", json: { name: "E2E User", email: "e2e@x.dev", password: "a-long-password" } }); check("register succeeds", r.status === 201, r.status);
  check("session cookie is set", jar.has("session") && /httponly/i.test(r.headers.getSetCookie().join(";")) && /samesite=lax/i.test(r.headers.getSetCookie().join(";")), r.headers.getSetCookie().join(" | "));
  r = await call("/"); const dash = await r.text(); check("dashboard renders for a signed-in user", r.status === 200 && dash.includes("Good morning"), r.status);
  for (const p of ["/converter", "/engineering", "/erd", "/diagrams", "/team", "/billing", "/join", "/projects", "/templates", "/settings"]) { r = await call(p); check(`${p} renders when signed in`, r.status === 200, r.status); }
  r = await call("/ai"); check("/ai redirects to /diagrams", r.status === 307 && r.headers.get("location").endsWith("/diagrams"), r.status);
  // --- conversions through the real worker
  r = await upload("broken.docx", "PK-not-really", "pdf"); check("docx upload accepted", r.status === 201, r.status);
  r = await upload("notes.md", "# Hello\n\nSome **bold** text.\n", "html"); const job = await r.json(); check("markdown upload accepted", r.status === 201, r.status);
  const done = await wait(async () => { const l = await (await call("/api/conversions")).json(); const j = l.find((x) => x.id === job.id); return j && ["completed", "failed"].includes(j.status) ? j : null; });
  check("worker converts markdown to HTML", done?.status === "completed", JSON.stringify(done));
  r = await call(`/api/conversions/${job.id}/download`); const html = await r.text(); check("converted file downloads with the right content", r.status === 200 && /<h1[^>]*>Hello<\/h1>/.test(html) && /attachment/.test(r.headers.get("content-disposition") ?? ""), html.slice(0, 80));
  const docx = (await (await call("/api/conversions")).json()).find((x) => x.file_name === "broken.docx");
  const failed = await wait(async () => { const l = await (await call("/api/conversions")).json(); const j = l.find((x) => x.file_name === "broken.docx"); return j?.status === "failed" ? j : null; });
  check("job needing Docker fails cleanly with an error message", !!failed?.error, JSON.stringify(docx)); console.log(`      (docx error shown to the user: "${failed?.error}")`);
  r = await upload("big.md", "# Big\n" + "lorem ipsum dolor sit amet\n".repeat(120000), "html"); const big = await r.json(); check("3 MB upload accepted", r.status === 201, r.status);
  check("3 MB file converts", !!(await wait(async () => { const l = await (await call("/api/conversions")).json(); return l.find((x) => x.id === big.id)?.status === "completed"; })));
  r = await upload("x.pdf", "not a pdf", "txt"); check("fake PDF is rejected", r.status === 415, r.status);
  for (const p of ["/projects", "/templates", "/settings"]) { r = await call(p); check(`${p} is a real page, not a placeholder`, r.status === 200 && !(await r.text()).includes("not built yet"), r.status); }
  r = await call("/templates"); check("templates page lists templates", (await r.text()).includes("Hospital management"));
  r = await call("/api/projects", { method: "POST", json: { name: "E2E project", kind: "document" } }); check("project is created", r.status === 201, r.status);
  r = await call("/api/projects?q=e2e"); check("project search finds it", (await r.json()).length === 1);
  r = await call("/api/account", { method: "PATCH", json: { name: "Renamed" } }); r = await call("/api/account"); check("account name updates", (await r.json()).name === "Renamed");
  r = await call("/documents"); check("/documents renders", r.status === 200, r.status);
  r = await call("/api/documents", { method: "POST", json: { title: "E2E doc" } }); const doc = await r.json(); check("document is created", r.status === 201, r.status);
  r = await call(`/documents/${doc.id}`); check("editor page renders on the server without crashing", r.status === 200, r.status);
  r = await call(`/api/documents/${doc.id}`, { method: "PUT", json: { title: "E2E doc", baseVersion: 1, content: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Saved over HTTP" }] }] } } }); check("document saves", r.status === 200, r.status);
  r = await call(`/api/documents/${doc.id}/export?format=md`); check("Markdown export contains the text", (await r.text()).includes("Saved over HTTP"));
  r = await call(`/api/documents/${doc.id}/export?format=docx`); check("Word export is a real .docx file", Buffer.from(await r.arrayBuffer()).subarray(0, 2).toString() === "PK");
  r = await call(`/api/documents/${doc.id}`, { method: "PUT", json: { title: "x", baseVersion: 2, content: { type: "doc", content: [{ type: "script" }] } } }); check("unsafe document content is rejected", r.status === 400, r.status);
  // --- PDF toolkit over real HTTP
  const { PDFDocument } = await import("pdf-lib"); const mk = async (n) => { const d = await PDFDocument.create(); for (let i = 0; i < n; i++) d.addPage([200, 200]); return d.save(); };
  const pdfForm = async (op, files, extra = {}) => { const f = new FormData(); f.append("operation", op); for (const b of files) f.append("file", new File([b], "a.pdf")); for (const [k, v] of Object.entries(extra)) f.append(k, v); return call("/api/pdf", { method: "POST", form: f }); };
  r = await pdfForm("merge", [await mk(2), await mk(3)]); check("PDF merge returns a 5-page PDF", r.status === 200 && (await PDFDocument.load(new Uint8Array(await r.arrayBuffer()))).getPageCount() === 5, r.status);
  r = await pdfForm("delete", [await mk(1)], { pages: "1" }); check("deleting every page is refused with a message", r.status === 400 && /every page/.test((await r.json()).error), r.status);
  // --- diagrams, teams, billing
  r = await call("/api/diagrams?type=mermaid", { method: "PUT", json: { source: "flowchart TD\nA-->B" } }); const d = await r.json(); check("diagram saves", r.status === 200 && d.version === 1, r.status);
  r = await call(`/api/diagrams/${d.id}`, { method: "PUT", json: { baseVersion: 1, graph: { source: "flowchart TD\nA-->C" } } }); check("versioned update works", r.status === 200, r.status);
  r = await call(`/api/diagrams/${d.id}`, { method: "PUT", json: { baseVersion: 1, graph: { source: "flowchart TD\nA-->D" } } }); check("stale update is refused with 409", r.status === 409, r.status);
  r = await call("/api/orgs", { method: "POST", json: { name: "E2E Team" } }); const org = await r.json(); check("team is created", r.status === 201, r.status);
  r = await call(`/api/diagrams/${d.id}/share`, { method: "POST", json: { orgId: org.id } }); check("diagram shares with the team", r.status === 200, r.status);
  r = await call(`/api/orgs/${org.id}/audit`); check("audit log lists events", r.status === 200 && (await r.json()).length >= 2, r.status);
  r = await call("/api/billing"); const b = await r.json(); check("billing shows the free plan", b.plan === "free" && b.conversions >= 3, JSON.stringify(b));
  for (const [p, m, body] of [["/api/ai/diagram", "POST", { prompt: "a login flow" }], ["/api/billing/checkout", "POST", { plan: "pro" }], ["/api/auth/sso/start", "GET"]]) { r = await call(p, { method: m, json: body }); check(`${p} reports it is not configured (503)`, r.status === 503, r.status); }
  r = await call("/api/billing/webhook", { method: "POST", json: { type: "x" } }); check("webhook rejects unsigned calls", r.status === 400, r.status);
  // --- password reset and rate limiting over real HTTP
  r = await call("/api/auth/forgot", { method: "POST", json: { email: "e2e@x.dev" } }); check("forgot password responds 200", r.status === 200, r.status);
  check("reset email is logged when Gmail is not configured", !!(await wait(() => logs.some((l) => l.includes("/reset?token=")), 20000)));
  const ip = { "x-forwarded-for": "7.7.7.7" }; let last;
  for (let i = 0; i < 5; i++) { last = await call("/api/auth/login", { method: "POST", json: { email: "e2e@x.dev", password: "wrong-password" }, headers: ip, cookies: false }); }
  check("5 wrong logins return 401", last.status === 401, last.status);
  r = await call("/api/auth/login", { method: "POST", json: { email: "e2e@x.dev", password: "a-long-password" }, headers: ip, cookies: false }); check("6th attempt is locked out (429)", r.status === 429, r.status);
  // --- logout
  const old = new Map(jar); r = await call("/api/auth/logout", { method: "POST" }); check("logout redirects to /login", r.status === 303, r.status);
  jar.clear(); old.forEach((v, k) => jar.set(k, v)); r = await call("/api/conversions"); check("old session token stops working after logout", r.status === 401, r.status);
  check("worker is still running after the failed job", procs[1].exitCode === null);
} catch (e) { fail++; console.log("FAIL  script error:", e); }
finally {
  console.log(`\n${pass} passed, ${fail} failed`); if (fail) console.log("--- server/worker logs ---\n" + logs.slice(-15).join(""));
  procs.forEach((p) => p.kill()); await pgd.stop(); process.exit(fail ? 1 : 0);
}
