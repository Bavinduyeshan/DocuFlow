import { describe, it, expect } from "vitest";
import JSZip from "jszip";
import { toMarkdown, toDocx } from "@/lib/doc-export";
const t = (text: string, marks?: { type: string; attrs?: Record<string, unknown> }[]) => ({ type: "text", text, marks });
const doc = { type: "doc", content: [
  { type: "heading", attrs: { level: 2 }, content: [t("Plan")] },
  { type: "paragraph", content: [t("Hello "), t("bold", [{ type: "bold" }]), t(" and "), t("site", [{ type: "link", attrs: { href: "https://a.dev" } }]), t(" 1*2")] },
  { type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [t("one")] }] }, { type: "listItem", content: [{ type: "paragraph", content: [t("two")] }] }] },
  { type: "orderedList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [t("first")] }] }] },
  { type: "blockquote", content: [{ type: "paragraph", content: [t("quoted")] }] },
  { type: "codeBlock", attrs: { language: "ts" }, content: [t("const a = 1;")] },
  { type: "table", content: [{ type: "tableRow", content: [{ type: "tableHeader", content: [{ type: "paragraph", content: [t("A")] }] }, { type: "tableHeader", content: [{ type: "paragraph", content: [t("B")] }] }] }, { type: "tableRow", content: [{ type: "tableCell", content: [{ type: "paragraph", content: [t("1")] }] }, { type: "tableCell", content: [{ type: "paragraph", content: [t("2|3")] }] }] }] },
] };
describe("Markdown export", () => {
  const md = toMarkdown("My Doc", doc);
  it("renders headings, formatting, links and escapes markdown characters", () => { expect(md).toContain("# My Doc"); expect(md).toContain("## Plan"); expect(md).toContain("**bold**"); expect(md).toContain("[site](https://a.dev)"); expect(md).toContain("1\\*2"); });
  it("renders lists, quotes, code and tables", () => { expect(md).toContain("- one\n- two"); expect(md).toContain("1. first"); expect(md).toContain("> quoted"); expect(md).toContain("```ts\nconst a = 1;\n```"); expect(md).toContain("| A | B |\n| --- | --- |\n| 1 | 2\\|3 |"); });
});
describe("DOCX export", () => {
  it("produces a valid Word file containing the text", async () => {
    const buf = await toDocx("My Doc", doc); expect(buf.subarray(0, 2).toString()).toBe("PK");
    const xml = await (await JSZip.loadAsync(buf)).file("word/document.xml")!.async("string");
    for (const s of ["My Doc", "Plan", "bold", "one", "first", "quoted", "const a = 1;", "2|3"]) expect(xml, s).toContain(s);
  });
});
