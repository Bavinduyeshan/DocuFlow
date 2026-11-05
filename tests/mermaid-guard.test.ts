import { describe, it, expect } from "vitest";
import { cleanMermaid } from "@/lib/mermaid-guard";
describe("cleanMermaid (untrusted AI output)", () => {
  it("strips code fences and keeps valid diagrams", () => { expect(cleanMermaid("```mermaid\nflowchart TD\n A-->B\n```")).toBe("flowchart TD\n A-->B"); });
  it("accepts every allowed diagram type", () => { for (const k of ["graph LR", "sequenceDiagram", "classDiagram", "stateDiagram-v2", "erDiagram"]) expect(cleanMermaid(`${k}\n A-->B`)).not.toBeNull(); });
  it.each([
    ["init directives", "flowchart TD\n%%{init: {'securityLevel':'loose'}}%%\nA-->B"],
    ["click handlers", 'flowchart TD\nA-->B\nclick A href "javascript:alert(1)"'],
    ["script tags", "flowchart TD\nA[<script>alert(1)</script>]"],
    ["unknown types", "gantt\n title x"],
    ["prose instead of a diagram", "Sure! Here is your diagram."],
    ["empty output", "  "],
    ["oversized output", "flowchart TD\n" + "A-->B\n".repeat(2000)],
  ])("rejects %s", (_n, src) => { expect(cleanMermaid(src)).toBeNull(); });
});
