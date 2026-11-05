import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import * as ops from "@/lib/pdf-ops";
import { make } from "./pdf-helper";
const widths = async (b: Uint8Array) => (await PDFDocument.load(b)).getPages().map((p) => p.getWidth());
describe("parsePages", () => {
  it("parses pages and ranges", () => { expect(ops.parsePages("1-3, 5", 6)).toEqual([0, 1, 2, 4]); });
  it.each([["0", /between 1 and 4/], ["2-9", /between 1 and 4/], ["3-1", /between 1 and 4/], ["a", /not a valid/], ["", /at least one/]])("rejects %j", (s, msg) => { expect(() => ops.parsePages(s, 4)).toThrow(msg); });
});
describe("PDF operations", () => {
  it("merges in order", async () => { expect(await widths(await ops.merge([await make(2, 100), await make(1, 500)]))).toEqual([100, 101, 500]); });
  it("extracts pages", async () => { expect(await widths(await ops.extract(await make(5), "2-3,5"))).toEqual([101, 102, 104]); });
  it("deletes pages but never all of them", async () => { expect(await widths(await ops.remove(await make(4), "2"))).toEqual([100, 102, 103]); await expect(ops.remove(await make(2), "1-2")).rejects.toThrow(/every page/); });
  it("rotates chosen pages, or all when none are given", async () => {
    const r = await PDFDocument.load(await ops.rotate(await make(3), "2", 90)); expect(r.getPages().map((p) => p.getRotation().angle)).toEqual([0, 90, 0]);
    const all = await PDFDocument.load(await ops.rotate(await make(2), "", 180)); expect(all.getPages().map((p) => p.getRotation().angle)).toEqual([180, 180]);
    await expect(ops.rotate(await make(1), "1", 45)).rejects.toThrow(/90, 180 or 270/);
  });
  it("reorders, and insists on a complete order", async () => { expect(await widths(await ops.reorder(await make(3), "3,1,2"))).toEqual([102, 100, 101]); await expect(ops.reorder(await make(3), "1,1,2")).rejects.toThrow(/exactly once/); });
  it("adds page numbers and watermarks without changing the page count", async () => {
    expect((await PDFDocument.load(await ops.pageNumbers(await make(3)))).getPageCount()).toBe(3);
    expect((await PDFDocument.load(await ops.watermark(await make(2), "DRAFT"))).getPageCount()).toBe(2);
    await expect(ops.watermark(await make(1), "草稿")).rejects.toThrow(/Latin/); await expect(ops.watermark(await make(1), " ")).rejects.toThrow(/watermark text/);
  });
  it("sets metadata", async () => { const d = await PDFDocument.load(await ops.setMetadata(await make(1), { title: "Report", author: "Ann" })); expect([d.getTitle(), d.getAuthor()]).toEqual(["Report", "Ann"]); });
  it("reports damaged files in plain language", async () => { await expect(ops.extract(new TextEncoder().encode("%PDF-1.4 garbage"), "1")).rejects.toThrow(/damaged or password-protected/); });
});
