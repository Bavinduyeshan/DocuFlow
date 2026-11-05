import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import { register } from "./helpers";
import { make } from "../pdf-helper";
const post = async (op: string, files: Uint8Array[], extra: Record<string, string> = {}) => {
  const { POST } = await import("@/app/api/pdf/route"); const f = new FormData(); f.append("operation", op);
  files.forEach((b, i) => f.append("file", new File([b as BlobPart], `f${i}.pdf`))); Object.entries(extra).forEach(([k, v]) => f.append(k, v));
  return POST(new Request("http://localhost/api/pdf", { method: "POST", body: f }));
};
describe("/api/pdf", () => {
  it("requires sign-in", async () => { expect((await post("merge", [await make(1), await make(1)])).status).toBe(401); });
  it("merges PDFs and returns a real PDF", async () => {
    await register("a@x.dev"); const res = await post("merge", [await make(2), await make(1)]);
    expect(res.status).toBe(200); expect(res.headers.get("content-type")).toBe("application/pdf");
    expect((await PDFDocument.load(new Uint8Array(await res.arrayBuffer()))).getPageCount()).toBe(3);
  });
  it("explains bad input", async () => {
    await register("a@x.dev"); const one = await make(3);
    expect((await post("merge", [one])).status).toBe(400);
    expect((await post("explode", [one])).status).toBe(400);
    const bad = await post("extract", [one], { pages: "9" }); expect(bad.status).toBe(400); expect((await bad.json()).error).toMatch(/between 1 and 3/);
    expect((await post("extract", [new TextEncoder().encode("not a pdf")], { pages: "1" })).status).toBe(415);
    expect((await post("extract", [new TextEncoder().encode("%PDF-1.4 junk")], { pages: "1" })).status).toBe(400);
  });
});
