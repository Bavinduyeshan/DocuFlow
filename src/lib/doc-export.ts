import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, LevelFormat, ExternalHyperlink } from "docx";
import type { DocNode } from "./doc-schema";
const esc = (s: string) => s.replace(/([\\`*_[\]#])/g, "\\$1");
function mdText(t: DocNode) {
  let s = esc(t.text ?? "");
  for (const m of t.marks ?? []) { if (m.type === "bold") s = `**${s}**`; else if (m.type === "italic") s = `*${s}*`; else if (m.type === "strike") s = `~~${s}~~`; else if (m.type === "code") s = `\`${t.text}\``; else if (m.type === "link") s = `[${s}](${m.attrs?.href})`; }
  return s;
}
const mdInline = (n: DocNode): string => (n.content ?? []).map((c) => (c.type === "text" ? mdText(c) : c.type === "hardBreak" ? "  \n" : mdInline(c))).join("");
function mdBlock(n: DocNode): string {
  const kids = (n.content ?? []).map(mdBlock).filter((x) => x !== "");
  switch (n.type) {
    case "paragraph": return mdInline(n);
    case "heading": return `${"#".repeat(Number(n.attrs?.level ?? 1))} ${mdInline(n)}`;
    case "bulletList": return (n.content ?? []).map((li) => "- " + mdBlock(li).split("\n").join("\n  ")).join("\n");
    case "orderedList": return (n.content ?? []).map((li, i) => `${i + 1}. ` + mdBlock(li).split("\n").join("\n   ")).join("\n");
    case "listItem": return kids.join("\n");
    case "blockquote": return kids.join("\n\n").split("\n").map((l) => "> " + l).join("\n");
    case "codeBlock": return "```" + (n.attrs?.language ?? "") + "\n" + (n.content ?? []).map((c) => c.text ?? "").join("") + "\n```";
    case "horizontalRule": return "---";
    case "table": { const rows = (n.content ?? []).map((r) => "| " + (r.content ?? []).map((c) => mdInline({ type: "x", content: (c.content ?? []).flatMap((p) => p.content ?? []) }).replace(/\|/g, "\\|")).join(" | ") + " |"); return rows.length ? [rows[0], "|" + " --- |".repeat((n.content?.[0]?.content ?? []).length), ...rows.slice(1)].join("\n") : ""; }
    default: return kids.join("\n\n");
  }
}
export function toMarkdown(title: string, doc: DocNode) { return `# ${esc(title)}\n\n${(doc.content ?? []).map(mdBlock).filter((x) => x !== "").join("\n\n")}\n`; }
const runs = (n: DocNode, mono = false) => (n.content ?? []).flatMap((c) => {
  if (c.type !== "text") return [];
  const has = (t: string) => c.marks?.some((m) => m.type === t); const run = new TextRun({ text: c.text ?? "", bold: has("bold"), italics: has("italic"), strike: has("strike"), font: mono || has("code") ? "Courier New" : undefined });
  const link = c.marks?.find((m) => m.type === "link"); return [link ? new ExternalHyperlink({ link: String(link.attrs?.href), children: [run] }) : run];
});
let listId = 0;
function dxBlock(n: DocNode, list?: { ordered: boolean; level: number; id: number }, quote = false): (Paragraph | Table)[] {
  switch (n.type) {
    case "paragraph": return [new Paragraph({ children: runs(n), ...(quote ? { indent: { left: 720 } } : {}), ...(list ? (list.ordered ? { numbering: { reference: "ol", level: list.level, instance: list.id } } : { bullet: { level: list.level } }) : {}) })];
    case "heading": return [new Paragraph({ heading: [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4, HeadingLevel.HEADING_5, HeadingLevel.HEADING_6][Number(n.attrs?.level ?? 1) - 1], children: runs(n) })];
    case "bulletList": case "orderedList": { const id = ++listId, level = list ? list.level + 1 : 0; return (n.content ?? []).flatMap((li) => (li.content ?? []).flatMap((b) => dxBlock(b, { ordered: n.type === "orderedList", level: Math.min(level, 3), id }))); }
    case "blockquote": return (n.content ?? []).flatMap((b) => dxBlock(b, undefined, true));
    case "codeBlock": return [new Paragraph({ children: [new TextRun({ text: (n.content ?? []).map((c) => c.text ?? "").join(""), font: "Courier New" })] })];
    case "table": return [new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: (n.content ?? []).map((r) => new TableRow({ children: (r.content ?? []).map((c) => new TableCell({ children: (c.content ?? []).flatMap((b) => dxBlock(b)).filter((x): x is Paragraph => x instanceof Paragraph).concat(c.content?.length ? [] : [new Paragraph("")]) })) })) })];
    default: return [];
  }
}
export async function toDocx(title: string, doc: DocNode) {
  const levels = [0, 1, 2, 3].map((l) => ({ level: l, format: LevelFormat.DECIMAL, text: `%${l + 1}.`, alignment: "start" as const }));
  const d = new Document({ numbering: { config: [{ reference: "ol", levels }] }, sections: [{ children: [new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(title)] }), ...(doc.content ?? []).flatMap((b) => dxBlock(b))] }] });
  return Packer.toBuffer(d);
}
