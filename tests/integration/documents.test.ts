import { describe, it, expect } from "vitest";
import JSZip from "jszip";
import { req, register, as } from "./helpers";
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const body = (text: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });
async function setup() {
  const list = await import("@/app/api/documents/route"); const one = await import("@/app/api/documents/[id]/route"); const ver = await import("@/app/api/documents/[id]/versions/route"); const exp = await import("@/app/api/documents/[id]/export/route");
  const S = { A: await register("a@x.dev"), B: await register("b@x.dev") }; as(S.A);
  const { id, version } = await (await list.POST(req("/d", "POST", { title: "Plan" }))).json();
  const put = (content: unknown, baseVersion: number, title = "Plan") => one.PUT(req("/d", "PUT", { title, content, baseVersion }), ctx(id));
  return { list, one, ver, exp, S, id, version, put };
}
describe("documents", () => {
  it("requires sign-in", async () => { const { GET } = await import("@/app/api/documents/route"); expect((await GET()).status).toBe(401); });
  it("creates, saves, lists and deletes", async () => {
    const { list, one, id, version, put } = await setup(); expect(version).toBe(1);
    const r = await put(body("Hello"), 1); expect((await r.json()).version).toBe(2);
    expect((await (await one.GET(req("/d"), ctx(id))).json()).content).toEqual(body("Hello"));
    expect((await (await list.GET()).json()).map((d: { title: string }) => d.title)).toEqual(["Plan"]);
    expect((await one.DELETE(req("/d", "DELETE"), ctx(id))).status).toBe(204); expect((await one.GET(req("/d"), ctx(id))).status).toBe(404);
  });
  it("keeps documents private to their owner", async () => {
    const { one, ver, exp, S, id, put } = await setup(); as(S.B);
    for (const res of [await one.GET(req("/d"), ctx(id)), await put(body("x"), 1), await one.DELETE(req("/d", "DELETE"), ctx(id)), await ver.GET(req("/v"), ctx(id)), await exp.GET(req("/e?format=md"), ctx(id))]) expect(res.status).toBe(404);
  });
  it("rejects unsafe or invalid content, and oversized documents", async () => {
    const { put, one, id } = await setup();
    expect((await put({ type: "doc", content: [{ type: "script" }] }, 1)).status).toBe(400);
    expect((await put({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }] }] }, 1)).status).toBe(400);
    expect((await put(body("x"), 1, "")).status).toBe(400);
    expect((await put(body("x".repeat(1_100_000)), 1)).status).toBe(413);
    expect((await (await one.GET(req("/d"), ctx(id))).json()).version).toBe(1); // nothing was stored
  });
  it("refuses saves made on an out-of-date copy", async () => {
    const { put } = await setup(); expect((await put(body("a"), 1)).status).toBe(200);
    const stale = await put(body("b"), 1); expect(stale.status).toBe(409); expect((await stale.json()).currentVersion).toBe(2);
  });
  it("keeps restore points and restores them", async () => {
    const { ver, one, id, put } = await setup(); await put(body("first draft"), 1); await put(body("second draft"), 2);
    const versions = await (await ver.GET(req("/v"), ctx(id))).json(); expect(versions.length).toBe(1); // snapshots are throttled to one per 5 minutes
    expect((await ver.POST(req("/v", "POST", { versionId: versions[0].id }), ctx(id))).status).toBe(200);
    expect((await (await one.GET(req("/d"), ctx(id))).json()).content).toEqual({ type: "doc", content: [{ type: "paragraph" }] }); // the snapshot taken before the first save
    expect((await ver.POST(req("/v", "POST", { versionId: "00000000-0000-0000-0000-000000000000" }), ctx(id))).status).toBe(404);
  });
  it("exports Markdown and Word", async () => {
    const { exp, id, put } = await setup(); await put(body("Exported text"), 1);
    const md = await exp.GET(req("/e?format=md"), ctx(id)); expect(md.status).toBe(200); expect(await md.text()).toContain("Exported text");
    const docx = await exp.GET(req("/e?format=docx"), ctx(id)); expect(docx.headers.get("content-disposition")).toContain("Plan.docx");
    expect(await (await JSZip.loadAsync(await docx.arrayBuffer())).file("word/document.xml")!.async("string")).toContain("Exported text");
    expect((await exp.GET(req("/e?format=pdf"), ctx(id))).status).toBe(400);
  });
});
