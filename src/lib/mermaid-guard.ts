const KINDS = /^(flowchart|graph|sequenceDiagram|classDiagram|stateDiagram(-v2)?|erDiagram)\b/;
/** Cleans and validates untrusted model output. Returns null if it must not be shown. */
export function cleanMermaid(raw: string): string | null {
  const s = raw.replace(/^```(?:mermaid)?\s*/i, "").replace(/```\s*$/, "").trim();
  if (!s || s.length > 8000 || !KINDS.test(s) || /%%\{|^\s*click\s|<script|javascript:/im.test(s)) return null;
  return s;
}
