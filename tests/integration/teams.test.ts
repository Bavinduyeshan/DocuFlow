import { describe, it, expect, vi } from "vitest";
import pg from "pg";
import { sendMail } from "@/lib/mail";
import { req, register, as } from "./helpers";
const pool = () => new pg.Pool({ connectionString: process.env.DATABASE_URL });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const token = () => vi.mocked(sendMail).mock.calls.at(-1)![2].match(/token=([a-f0-9]{64})/)![1];
const uid = async (email: string) => { const p = pool(); const r = await p.query("SELECT id FROM users WHERE email=$1", [email]); await p.end(); return r.rows[0].id as string; };
async function setup() {
  const orgs = await import("@/app/api/orgs/route"); const inv = await import("@/app/api/orgs/[id]/invites/route"); const acc = await import("@/app/api/invites/accept/route"); const mem = await import("@/app/api/orgs/[id]/members/route");
  const S = { A: await register("a@x.dev"), B: await register("b@x.dev"), C: await register("c@x.dev") };
  as(S.A); const org = await (await orgs.POST(req("/o", "POST", { name: "Clinic" }))).json();
  const invite = async (who: keyof typeof S, email: string, role: string) => { as(S[who]); return inv.POST(req("/i", "POST", { email, role }), ctx(org.id)); };
  const accept = async (who: keyof typeof S) => { as(S[who]); return acc.POST(req("/a", "POST", { token: token() })); };
  return { S, org, invite, accept, mem, orgs };
}
describe("teams", () => {
  it("creates a team with the creator as owner", async () => { const { org, orgs, S } = await setup(); expect(org.role).toBe("owner"); as(S.A); expect(await (await orgs.GET()).json()).toHaveLength(1); as(S.B); expect(await (await orgs.GET()).json()).toEqual([]); });
  it("invites, accepts and lists members; outsiders are refused", async () => {
    const { S, org, invite, accept, mem } = await setup();
    expect((await invite("A", "b@x.dev", "editor")).status).toBe(201); expect((await accept("B")).status).toBe(200);
    as(S.B); expect((await (await mem.GET(req("/m"), ctx(org.id))).json()).map((m: { role: string }) => m.role).sort()).toEqual(["editor", "owner"]);
    as(S.C); expect((await mem.GET(req("/m"), ctx(org.id))).status).toBe(403);
  });
  it("enforces roles when inviting", async () => {
    const { S, org, invite, accept } = await setup();
    await invite("A", "b@x.dev", "editor"); await accept("B");
    expect((await invite("B", "c@x.dev", "viewer")).status).toBe(403); // editors can not invite
    await invite("A", "c@x.dev", "admin"); await accept("C");
    expect((await invite("C", "d@x.dev", "admin")).status).toBe(403); // admins can not grant admin
    expect((await invite("C", "d@x.dev", "viewer")).status).toBe(201);
    expect(org.id).toBeTruthy(); expect(S).toBeTruthy();
  });
  it("only lets the invited email accept, and keeps the invite valid", async () => {
    const { S, invite, accept } = await setup();
    await invite("A", "b@x.dev", "viewer");
    const wrong = await accept("C"); expect(wrong.status).toBe(403);
    as(S.B); expect((await (await import("@/app/api/invites/accept/route")).POST(req("/a", "POST", { token: token() }))).status).toBe(200);
  });
  it("rejects expired invites", async () => {
    const { invite, accept } = await setup(); await invite("A", "b@x.dev", "viewer");
    const p = pool(); await p.query("UPDATE org_invites SET expires_at = now() - interval '1 minute'"); await p.end();
    expect((await accept("B")).status).toBe(400);
  });
  it("removes members but never the owner", async () => {
    const { S, org, invite, accept, mem } = await setup();
    await invite("A", "b@x.dev", "editor"); await accept("B"); await invite("A", "c@x.dev", "admin"); await accept("C");
    const [a, b] = [await uid("a@x.dev"), await uid("b@x.dev")];
    as(S.C); expect((await mem.DELETE(req(`/m?userId=${a}`, "DELETE"), ctx(org.id))).status).toBe(403);
    expect((await mem.DELETE(req(`/m?userId=${b}`, "DELETE"), ctx(org.id))).status).toBe(204);
    as(S.B); expect((await mem.GET(req("/m"), ctx(org.id))).status).toBe(403);
  });
});
describe("plan limits", () => {
  it("blocks uploads over the monthly quota until the plan is upgraded", async () => {
    const { POST } = await import("@/app/api/conversions/route"); const { GET } = await import("@/app/api/billing/route");
    await register("a@x.dev"); const id = await uid("a@x.dev"); const p = pool();
    await p.query("INSERT INTO conversion_jobs(owner_id,file_name,source_fmt,target_fmt) SELECT $1,'f.pdf','pdf','txt' FROM generate_series(1,20)", [id]);
    const up = () => { const f = new FormData(); f.append("file", new File(["%PDF-1.4"], "a.pdf")); f.append("target", "txt"); return POST(new Request("http://localhost/api/conversions", { method: "POST", body: f })); };
    expect((await up()).status).toBe(402);
    expect((await (await GET()).json()).conversions).toBe(20);
    await p.query("UPDATE users SET plan='pro' WHERE id=$1", [id]); await p.end();
    expect((await up()).status).toBe(201);
  });
});
