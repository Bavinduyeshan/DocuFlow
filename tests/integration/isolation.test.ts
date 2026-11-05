import { describe, it, expect } from "vitest";
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import pg from "pg";
import { req, register, as } from "./helpers";
const pool = () => new pg.Pool({ connectionString: process.env.DATABASE_URL });
const form = (name: string, bytes: string, target = "txt") => { const f = new FormData(); f.append("file", new File([bytes], name)); f.append("target", target); return new Request("http://localhost/api/conversions", { method: "POST", body: f }); };
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
describe("unauthenticated access", () => {
  it("is refused with 401 on every data route", async () => {
    const c = await import("@/app/api/conversions/route"); const d = await import("@/app/api/diagrams/route"); const one = await import("@/app/api/conversions/[id]/route"); const dl = await import("@/app/api/conversions/[id]/download/route");
    const id = "00000000-0000-0000-0000-000000000000";
    for (const r of [await c.GET(), await c.POST(form("a.pdf", "%PDF")), await d.GET(req("/d")), await d.PUT(req("/d", "PUT", {})), await one.PATCH(req("/p", "PATCH", {}), ctx(id)), await one.DELETE(req("/p", "DELETE"), ctx(id)), await dl.GET(req("/dl"), ctx(id))]) expect(r.status).toBe(401);
  });
});
describe("uploads", () => {
  it("rejects bad input", async () => {
    const { POST } = await import("@/app/api/conversions/route"); await register("a@x.dev");
    expect((await POST(form("fake.pdf", "not a pdf"))).status).toBe(415);
    expect((await POST(form("a.pdf", "%PDF-1.4", "exe"))).status).toBe(400);
    expect((await POST(new Request("http://localhost/api/conversions", { method: "POST", body: new FormData() }))).status).toBe(400);
  });
});
describe("per-user isolation", () => {
  it("keeps one user's conversion jobs and downloads away from another", async () => {
    const c = await import("@/app/api/conversions/route"); const one = await import("@/app/api/conversions/[id]/route"); const dl = await import("@/app/api/conversions/[id]/download/route");
    const A = await register("a@x.dev"); const B = await register("b@x.dev");
    as(A); const created = await c.POST(form("report.pdf", "%PDF-1.4 hello")); expect(created.status).toBe(201);
    const { id } = await created.json();
    expect((await (await c.GET()).json()).length).toBe(1);
    as(B);
    expect(await (await c.GET()).json()).toEqual([]);
    expect((await one.PATCH(req("/p", "PATCH", { status: "cancelled" }), ctx(id))).status).toBe(404);
    expect((await one.DELETE(req("/p", "DELETE"), ctx(id))).status).toBe(204);
    const p = pool();
    expect((await p.query("SELECT status FROM conversion_jobs WHERE id=$1", [id])).rows).toEqual([{ status: "queued" }]);
    const out = path.join(process.env.STORAGE_DIR!, "out", "r.txt"); mkdirSync(path.dirname(out), { recursive: true }); writeFileSync(out, "converted text");
    await p.query("UPDATE conversion_jobs SET status='completed', output_path=$2 WHERE id=$1", [id, out]); await p.end();
    expect((await dl.GET(req("/dl"), ctx(id))).status).toBe(404);
    as(A); const ok = await dl.GET(req("/dl"), ctx(id));
    expect(ok.status).toBe(200); expect(await ok.text()).toBe("converted text");
  });
  it("keeps saved diagrams private, versions them and validates them", async () => {
    const { GET, PUT } = await import("@/app/api/diagrams/route");
    const A = await register("a@x.dev"); const B = await register("b@x.dev");
    const graph = { nodes: [{ id: "n", name: "API", kind: "service", port: 8080, x: 1, y: 2 }], edges: [] };
    as(A); expect((await (await PUT(req("/d", "PUT", graph))).json()).version).toBe(1);
    expect((await (await PUT(req("/d", "PUT", graph))).json()).version).toBe(2);
    expect((await (await GET(req("/d"))).json()).graph).toEqual(graph);
    as(B); expect(await (await GET(req("/d"))).json()).toBeNull();
    as(A);
    expect((await PUT(req("/d", "PUT", { nodes: [{ ...graph.nodes[0], port: 99999 }], edges: [] }))).status).toBe(400);
    expect((await GET(req("/d?type=nope"))).status).toBe(400);
    expect((await PUT(req("/d?type=mermaid", "PUT", { source: "flowchart TD\nA-->B" }))).status).toBe(200);
    expect((await (await GET(req("/d?type=mermaid"))).json()).graph.source).toContain("flowchart");
  });
});
