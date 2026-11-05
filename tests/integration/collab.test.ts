import { describe, it, expect, vi, afterEach } from "vitest";
import { createHmac } from "node:crypto";
import pg from "pg";
import { sendMail } from "@/lib/mail";
import { getUser } from "@/lib/auth";
import { req, register, as, jar } from "./helpers";
const pool = () => new pg.Pool({ connectionString: process.env.DATABASE_URL });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const q = async (sql: string, args: unknown[] = []) => { const p = pool(); const r = await p.query(sql, args); await p.end(); return r.rows; };
afterEach(() => { vi.unstubAllGlobals(); });
async function world() {
  const orgs = await import("@/app/api/orgs/route"); const inv = await import("@/app/api/orgs/[id]/invites/route"); const acc = await import("@/app/api/invites/accept/route");
  const dg = await import("@/app/api/diagrams/route"); const one = await import("@/app/api/diagrams/[id]/route"); const share = await import("@/app/api/diagrams/[id]/share/route");
  const S = { A: await register("a@x.dev"), B: await register("b@x.dev"), C: await register("c@x.dev") };
  as(S.A); const org = await (await orgs.POST(req("/o", "POST", { name: "Clinic" }))).json();
  const join = async (who: "B" | "C", email: string, role: string) => { as(S.A); await inv.POST(req("/i", "POST", { email, role }), ctx(org.id)); const t = vi.mocked(sendMail).mock.calls.at(-1)![2].match(/token=([a-f0-9]{64})/)![1]; as(S[who]); await acc.POST(req("/a", "POST", { token: t })); };
  await join("B", "b@x.dev", "editor"); await join("C", "c@x.dev", "viewer");
  const graph = { nodes: [{ id: "n", name: "API", kind: "service", port: 8080, x: 1, y: 2 }], edges: [] };
  as(S.A); const { id } = await (await dg.PUT(req("/d", "PUT", graph))).json().then(async () => (await (await dg.GET(req("/d"))).json()));
  return { S, org, graph, id, one, share, orgs };
}
describe("sharing and live collaboration", () => {
  it("shares a diagram with a team and enforces roles", async () => {
    const { S, org, graph, id, one, share } = await world();
    as(S.B); expect((await one.GET(req("/d"), ctx(id))).status).toBe(404); // not shared yet
    as(S.A); expect((await share.POST(req("/s", "POST", { orgId: org.id }), ctx(id))).status).toBe(200);
    as(S.C); const v = await (await one.GET(req("/d"), ctx(id))).json(); expect(v.canEdit).toBe(false);
    expect((await one.PUT(req("/d", "PUT", { baseVersion: v.version, graph }), ctx(id))).status).toBe(403); // viewer
    as(S.B); expect((await one.PUT(req("/d", "PUT", { baseVersion: v.version, graph }), ctx(id))).status).toBe(200); // editor
    as(S.B); expect((await share.POST(req("/s", "POST", { orgId: null }), ctx(id))).status).toBe(404); // only the owner controls sharing
  });
  it("rejects edits made on an out-of-date copy", async () => {
    const { S, org, graph, id, one, share } = await world();
    as(S.A); await share.POST(req("/s", "POST", { orgId: org.id }), ctx(id));
    const base = (await (await one.GET(req("/d"), ctx(id))).json()).version;
    as(S.B); expect((await one.PUT(req("/d", "PUT", { baseVersion: base, graph }), ctx(id))).status).toBe(200);
    as(S.A); const stale = await one.PUT(req("/d", "PUT", { baseVersion: base, graph }), ctx(id));
    expect(stale.status).toBe(409); expect((await stale.json()).currentVersion).toBe(base + 1);
  });
  it("stops sharing when the owner removes the team", async () => {
    const { S, org, id, one, share } = await world();
    as(S.A); await share.POST(req("/s", "POST", { orgId: org.id }), ctx(id)); await share.POST(req("/s", "POST", { orgId: null }), ctx(id));
    as(S.B); expect((await one.GET(req("/d"), ctx(id))).status).toBe(404);
  });
  it("streams the current version over server-sent events", async () => {
    const { S, id } = await world(); const { GET } = await import("@/app/api/diagrams/[id]/events/route"); const ac = new AbortController();
    as(S.A); const res = await GET(new Request("http://x/e", { signal: ac.signal }), ctx(id));
    const { value } = await res.body!.getReader().read(); expect(new TextDecoder().decode(value)).toMatch(/^data: \{"version":\d+\}/); ac.abort();
  });
});
describe("audit log", () => {
  it("records team actions and only shows them to owners and admins", async () => {
    const { S, org } = await world(); const { GET } = await import("@/app/api/orgs/[id]/audit/route");
    as(S.A); const rows = await (await GET(req("/a"), ctx(org.id))).json(); const actions = rows.map((r: { action: string }) => r.action);
    expect(actions).toEqual(expect.arrayContaining(["org.create", "org.invite"]));
    as(S.C); expect((await GET(req("/a"), ctx(org.id))).status).toBe(403);
  });
  it("records failed and successful logins", async () => {
    const { POST } = await import("@/app/api/auth/login/route"); await register("a@x.dev");
    const go = (pw: string) => POST(req("/l", "POST", { email: "a@x.dev", password: pw }, { "x-forwarded-for": "9.9.9.9" }));
    await go("wrong-password"); await go("a-long-password");
    expect((await q("SELECT action FROM audit_events ORDER BY id")).map((r) => r.action)).toEqual(["login_failed", "login"]);
  });
});
describe("single sign-on", () => {
  const cfg = () => { Object.assign(process.env, { OIDC_ISSUER: "https://idp.test", OIDC_CLIENT_ID: "cid", OIDC_CLIENT_SECRET: "sec" }); };
  const idp = (info: object) => vi.stubGlobal("fetch", vi.fn(async (url: string) => Response.json(url.includes("well-known") ? { authorization_endpoint: "https://idp.test/auth", token_endpoint: "https://idp.test/token", userinfo_endpoint: "https://idp.test/userinfo" } : url.endsWith("/token") ? { access_token: "tok" } : info)));
  const begin = async () => { const { GET } = await import("@/app/api/auth/sso/start/route"); const res = await GET(); const u = new URL(res.headers.get("location")!); return { res, state: u.searchParams.get("state")!, u }; };
  const back = async (state: string) => (await import("@/app/api/auth/sso/callback/route")).GET(req(`/cb?code=abc&state=${state}`));
  it("is off until configured", async () => { delete process.env.OIDC_ISSUER; const { GET } = await import("@/app/api/auth/sso/start/route"); expect((await GET()).status).toBe(503); });
  it("signs in through the provider using state and PKCE, creating the account", async () => {
    cfg(); idp({ email: "Sso@X.dev", email_verified: true, name: "Sso User" });
    const { u, state } = await begin(); expect(u.searchParams.get("code_challenge_method")).toBe("S256");
    expect((await back(state)).headers.get("location")).toBe("http://localhost:3000/");
    expect((await getUser())?.email).toBe("sso@x.dev");
  });
  it("rejects a wrong state, and unverified emails", async () => {
    cfg(); idp({ email: "a@x.dev", email_verified: true }); await begin();
    expect((await back("forged")).headers.get("location")).toContain("sso=error"); expect(await getUser()).toBeNull();
    idp({ email: "b@x.dev", email_verified: false }); const { state } = await begin();
    expect((await back(state)).headers.get("location")).toContain("sso=error"); expect(await getUser()).toBeNull();
  });
  it("does not reuse a login attempt", async () => { cfg(); idp({ email: "a@x.dev", email_verified: true }); const { state } = await begin(); await back(state); jar.delete("session"); expect((await back(state)).headers.get("location")).toContain("sso=error"); expect(await getUser()).toBeNull(); });
});
describe("payments", () => {
  const SECRET = "whsec_test";
  const send = async (event: object, opts: { secret?: string; age?: number } = {}) => {
    const { POST } = await import("@/app/api/billing/webhook/route"); const body = JSON.stringify(event); const t = Math.floor(Date.now() / 1000) - (opts.age ?? 0);
    const sig = createHmac("sha256", opts.secret ?? SECRET).update(`${t}.${body}`).digest("hex");
    return POST(new Request("http://x/w", { method: "POST", body, headers: { "stripe-signature": `t=${t},v1=${sig}` } }));
  };
  it("upgrades the plan from a signed checkout event and logs it", async () => {
    process.env.STRIPE_WEBHOOK_SECRET = SECRET; await register("a@x.dev"); const [{ id }] = await q("SELECT id FROM users WHERE email='a@x.dev'");
    expect((await send({ type: "checkout.session.completed", data: { object: { client_reference_id: id, customer: "cus_1", metadata: { plan: "pro" } } } })).status).toBe(200);
    expect((await q("SELECT plan, stripe_customer_id FROM users WHERE id=$1", [id]))[0]).toEqual({ plan: "pro", stripe_customer_id: "cus_1" });
    expect((await q("SELECT action FROM audit_events WHERE action='plan.change'")).length).toBe(1);
    await send({ type: "customer.subscription.deleted", data: { object: { customer: "cus_1" } } });
    expect((await q("SELECT plan FROM users WHERE id=$1", [id]))[0].plan).toBe("free");
  });
  it("rejects forged, stale and unknown-plan events", async () => {
    process.env.STRIPE_WEBHOOK_SECRET = SECRET; await register("a@x.dev"); const [{ id }] = await q("SELECT id FROM users WHERE email='a@x.dev'");
    const ev = (plan: string) => ({ type: "checkout.session.completed", data: { object: { client_reference_id: id, metadata: { plan } } } });
    expect((await send(ev("pro"), { secret: "wrong" })).status).toBe(400);
    expect((await send(ev("pro"), { age: 3600 })).status).toBe(400);
    await send(ev("enterprise")); expect((await q("SELECT plan FROM users WHERE id=$1", [id]))[0].plan).toBe("free");
  });
  it("creates a Stripe checkout session for the signed-in user", async () => {
    Object.assign(process.env, { STRIPE_SECRET_KEY: "sk_test", STRIPE_PRICE_PRO: "price_pro" }); const { POST } = await import("@/app/api/billing/checkout/route");
    await register("a@x.dev"); const f = vi.fn(async () => Response.json({ url: "https://checkout.stripe.test/s" })); vi.stubGlobal("fetch", f);
    const res = await POST(req("/c", "POST", { plan: "pro" })); expect((await res.json()).url).toContain("checkout.stripe.test");
    const [, init] = f.mock.calls[0] as unknown as [string, RequestInit]; expect(String(init.body)).toContain("price_pro");
    delete process.env.STRIPE_PRICE_TEAM; expect((await POST(req("/c", "POST", { plan: "team" }))).status).toBe(503);
  });
});
describe("shared ERD diagrams", () => {
  it("validates ERD content by type when saving through the shared route", async () => {
    const dg = await import("@/app/api/diagrams/route"); const one = await import("@/app/api/diagrams/[id]/route");
    await register("a@x.dev"); const erd = { tables: [{ name: "t", cols: [{ name: "id", type: "uuid", pk: true, nullable: false, unique: false, ref: "" }] }] };
    const { id, version } = await (await dg.PUT(req("/d?type=erd", "PUT", erd))).json();
    expect((await one.PUT(req("/d", "PUT", { baseVersion: version, graph: { tables: [{ name: 1 }] } }), ctx(id))).status).toBe(400);
    expect((await one.PUT(req("/d", "PUT", { baseVersion: version, graph: erd }), ctx(id))).status).toBe(200);
  });
});
