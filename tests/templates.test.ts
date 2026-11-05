import { describe, it, expect } from "vitest";
import { MERMAID_TEMPLATES, ERD_TEMPLATES, CATALOG, DESCRIPTIONS } from "@/lib/templates";
import { cleanMermaid } from "@/lib/mermaid-guard";
import { toSql, toMermaidEr } from "@/lib/erd";
describe("template library", () => {
  it("has a description for every template", () => { for (const t of CATALOG) expect(DESCRIPTIONS[t.key], t.key).toBeTruthy(); });
  it.each(Object.entries(MERMAID_TEMPLATES))("Mermaid template %s is a safe, recognised diagram", (_k, src) => { expect(cleanMermaid(src)).not.toBeNull(); });
  it.each(Object.entries(ERD_TEMPLATES))("ERD template %s has no schema problems and can be drawn", (_k, tables) => { expect(toSql(tables).issues).toEqual([]); expect(toMermaidEr(tables)).toContain("erDiagram"); });
});
