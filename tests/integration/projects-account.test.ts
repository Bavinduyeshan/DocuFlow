import { describe, it, expect, vi } from "vitest";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import pg from "pg";
import { sendMail } from "@/lib/mail";
import { getUser } from "@/lib/auth";
import { req, register, login, as, PASSWORD } from "./helpers";
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const q = async (sql: string, a: unknown[] = []) => { const p = new pg.Pool({ connectionString: process.env.DATABASE_URL }); const r = await p.query(sql, a); await p.end(); return r.rows; };
describe("projects", () => {
  it("creates, searches, renames, trashes, restores and deletes", async () => {
    const { GET, POST } = await import("@/app/api/projects/route"); const one = await import("@/app/api/projects/[id]/route"); await register("a@x.dev");
    const mk = async (name: string) => (await (await POST(req("/p", "POST", { name, kind: "document" }))).json()).id as string;
    const a = await mk("Quarterly report"); await mk("Hospital design");
    expect((await (await GET(req("/p?q=report"))).json()).map((p: { name: string }) => p.name)).toEqual(["Quarterly report"]);
    expect((await (await GET(req("/p?q=%25"))).json())).toEqual([]); // wildcard characters are matched literally
    expect((await (await one.PATCH(req("/p", "PATCH", { name: "Annual report" }), ctx(a))).json()).name).toBe("Annual report");
    expect((await one.DELETE(req("/p", "DELETE"), ctx(a))).status).toBe(409); // must be trashed first
    await one.PATCH(req("/p", "PATCH", { trashed: true }), ctx(a));
    expect((await (await GET(req("/p"))).json()).length).toBe(1); expect((await (await GET(req("/p?trash=1"))).json()).length).toBe(1);
    await one.PATCH(req("/p", "PATCH", { trashed: false }), ctx(a)); expect((await (await GET(req("/p"))).json()).length).toBe(2);
    await one.PATCH(req("/p", "PATCH", { trashed: true }), ctx(a)); expect((await one.DELETE(req("/p", "DELETE"), ctx(a))).status).toBe(204);
  });
  it("validates input and keeps projects private", async () => {
    const { GET, POST } = await import("@/app/api/projects/route"); const one = await import("@/app/api/projects/[id]/route");
    const A = await register("a@x.dev"); const B = await register("b@x.dev");
    as(A); expect((await POST(req("/p", "POST", { name: "  ", kind: "document" }))).status).toBe(400); expect((await POST(req("/p", "POST", { name: "x", kind: "bogus" }))).status).toBe(400);
    const { id } = await (await POST(req("/p", "POST", { name: "Mine", kind: "diagram" }))).json();
    as(B); expect(await (await GET(req("/p"))).json()).toEqual([]); expect((await one.PATCH(req("/p", "PATCH", { name: "Stolen" }), ctx(id))).status).toBe(404);
    expect((await q("SELECT name FROM projects WHERE id=$1", [id]))[0].name).toBe("Mine");
  });
});
describe("fresh diagrams from templates", () => {
  it("?new=1 creates another diagram instead of replacing the saved one", async () => {
    const { PUT } = await import("@/app/api/diagrams/route"); await register("a@x.dev");
    const a = await (await PUT(req("/d?type=mermaid", "PUT", { source: "flowchart TD\nA-->B" }))).json();
    const b = await (await PUT(req("/d?type=mermaid&new=1", "PUT", { source: "flowchart TD\nX-->Y" }))).json();
    expect(b.id).not.toBe(a.id); expect(await q("SELECT count(*)::int AS n FROM diagrams")).toEqual([{ n: 2 }]);
  });
});
describe("account settings", () => {
  it("updates the name", async () => { const { GET, PATCH } = await import("@/app/api/account/route"); await register("a@x.dev"); await PATCH(req("/a", "PATCH", { name: "Ann Lee" })); expect((await (await GET()).json()).name).toBe("Ann Lee"); });
  it("changes the password, signs out other devices and keeps this one", async () => {
    const { POST } = await import("@/app/api/account/password/route"); const A1 = await register("a@x.dev");
    expect((await login("a@x.dev", PASSWORD, "5.5.5.1")).status).toBe(200); const A2 = new Map([...(await import("./helpers")).jar.save()]);
    as(A1); expect((await POST(req("/pw", "POST", { current: "wrong-password!", next: "brand-new-password" }))).status).toBe(403);
    expect((await POST(req("/pw", "POST", { current: PASSWORD, next: "short" }))).status).toBe(400);
    expect((await POST(req("/pw", "POST", { current: PASSWORD, next: "brand-new-password" }))).status).toBe(200);
    expect(await getUser()).not.toBeNull(); as(A2); expect(await getUser()).toBeNull();
    expect((await login("a@x.dev", "brand-new-password", "5.5.5.2")).status).toBe(200); expect((await login("a@x.dev", PASSWORD, "5.5.5.3")).status).toBe(401);
  });
  it("deletes the account with all its data and files, only with the right password", async () => {
    const { DELETE } = await import("@/app/api/account/route"); const { POST } = await import("@/app/api/projects/route"); await register("a@x.dev");
    await POST(req("/p", "POST", { name: "Mine", kind: "document" }));
    const f = path.join(process.env.STORAGE_DIR!, "in", "del.pdf"); mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, "x");
    await q("INSERT INTO conversion_jobs(owner_id,file_name,source_fmt,target_fmt,input_path) SELECT id,'f.pdf','pdf','txt',$1 FROM users", [f]);
    expect((await DELETE(req("/a", "DELETE", { password: "nope-nope-nope" }))).status).toBe(403); expect(existsSync(f)).toBe(true);
    expect((await DELETE(req("/a", "DELETE", { password: PASSWORD }))).status).toBe(200);
    expect(await q("SELECT (SELECT count(*) FROM users)::int AS u, (SELECT count(*) FROM projects)::int AS p, (SELECT count(*) FROM conversion_jobs)::int AS j")).toEqual([{ u: 0, p: 0, j: 0 }]); expect(existsSync(f)).toBe(false); expect(await getUser()).toBeNull();
  });
  it("refuses to delete an owner whose team still has other members", async () => {
    const { DELETE } = await import("@/app/api/account/route"); await register("a@x.dev"); const B = await register("b@x.dev"); as(await register("a2@x.dev"));
    const [{ id: org }] = await q("INSERT INTO organizations(name,owner_id) SELECT 'T', id FROM users WHERE email='a2@x.dev' RETURNING id");
    await q("INSERT INTO org_members(org_id,user_id,role) SELECT $1,id,CASE WHEN email='a2@x.dev' THEN 'owner' ELSE 'viewer' END FROM users WHERE email IN ('a2@x.dev','b@x.dev')", [org]);
    expect((await DELETE(req("/a", "DELETE", { password: PASSWORD }))).status).toBe(409); expect(B).toBeTruthy(); expect(vi.mocked(sendMail)).toBeDefined();
  });
});
