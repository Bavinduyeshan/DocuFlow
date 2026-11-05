import { describe, it, expect } from "vitest";
import { validateDoc, EMPTY_DOC } from "@/lib/doc-schema";
const doc = (...content: unknown[]) => ({ type: "doc", content });
const p = (text: string, marks?: unknown[]) => ({ type: "paragraph", content: [{ type: "text", text, marks }] });
describe("validateDoc (stored editor content)", () => {
  it("accepts normal documents", () => { expect(validateDoc(EMPTY_DOC)).toBeNull(); expect(validateDoc(doc({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Hi" }] }, p("x", [{ type: "bold" }, { type: "link", attrs: { href: "https://a.dev" } }])))).toBeNull(); });
  it.each([["unknown elements", doc({ type: "script" })], ["raw html nodes", doc({ type: "html", content: [] })], ["unknown formatting", doc(p("x", [{ type: "color" }]))], ["javascript links", doc(p("x", [{ type: "link", attrs: { href: "javascript:alert(1)" } }]))],
    ["a missing link", doc(p("x", [{ type: "link" }]))], ["bad headings", doc({ type: "heading", attrs: { level: 9 } })], ["non-documents", { type: "paragraph" }], ["null", null], ["arrays as nodes", doc([])]])("rejects %s", (_n, d) => { expect(validateDoc(d)).not.toBeNull(); });
  it("rejects very deep and very large documents", () => {
    let deep: any = { type: "paragraph" }; for (let i = 0; i < 30; i++) deep = { type: "blockquote", content: [deep] }; expect(validateDoc(doc(deep))).toMatch(/deeply/);
    expect(validateDoc(doc(...Array.from({ length: 20001 }, () => ({ type: "paragraph" }))))).toMatch(/too large/);
  });
});
