const NODES = new Set(["doc", "paragraph", "text", "heading", "bulletList", "orderedList", "listItem", "blockquote", "codeBlock", "horizontalRule", "hardBreak", "table", "tableRow", "tableCell", "tableHeader"]);
const MARKS = new Set(["bold", "italic", "strike", "code", "link"]);
export type DocNode = { type: string; attrs?: Record<string, unknown>; content?: DocNode[]; text?: string; marks?: { type: string; attrs?: Record<string, unknown> }[] };
export const EMPTY_DOC: DocNode = { type: "doc", content: [{ type: "paragraph" }] };
/** Allow-list check of stored editor content. Returns an error message, or null when the document is safe to store. */
export function validateDoc(doc: unknown): string | null {
  let count = 0;
  const walk = (n: any, depth: number): string | null => { // eslint-disable-line @typescript-eslint/no-explicit-any
    if (!n || typeof n !== "object" || Array.isArray(n)) return "Invalid content.";
    if (depth > 20) return "Content is nested too deeply."; if (++count > 20000) return "The document is too large.";
    if (!NODES.has(n.type)) return `Unsupported element: ${String(n.type).slice(0, 30)}.`;
    if (n.type === "text" && typeof n.text !== "string") return "Invalid text.";
    if (n.type === "heading" && ![1, 2, 3, 4, 5, 6].includes(n.attrs?.level)) return "Invalid heading.";
    if (n.marks !== undefined) {
      if (!Array.isArray(n.marks)) return "Invalid formatting.";
      for (const m of n.marks) { if (!m || !MARKS.has(m.type)) return "Unsupported formatting."; if (m.type === "link" && !/^(https?:\/\/|mailto:)/i.test(String(m.attrs?.href ?? ""))) return "Links must start with http://, https:// or mailto:."; }
    }
    if (n.content !== undefined) { if (!Array.isArray(n.content)) return "Invalid content."; for (const c of n.content) { const e = walk(c, depth + 1); if (e) return e; } }
    return null;
  };
  return (doc as DocNode)?.type === "doc" ? walk(doc, 0) : "Invalid document.";
}
