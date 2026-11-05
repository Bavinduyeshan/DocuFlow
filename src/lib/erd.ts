export type Col = { name: string; type: string; pk: boolean; nullable: boolean; unique: boolean; ref: string };
export type Table = { name: string; cols: Col[] };
export const id = (s: string) => s.toLowerCase().replace(/[^a-z0-9_]/g, "_").replace(/^(\d)/, "_$1");
export function parseSql(ddl: string): Table[] {
  const out: Table[] = [];
  for (const m of ddl.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?["`]?([\w.]+)["`]?\s*\(([\s\S]*?)\)\s*;/gi)) {
    const parts: string[] = []; let depth = 0, cur = "";
    for (const ch of m[2]) { if (ch === "(") depth++; if (ch === ")") depth--; if (ch === "," && !depth) { parts.push(cur); cur = ""; } else cur += ch; }
    parts.push(cur);
    const cols: Col[] = [];
    for (const raw of parts.map((x) => x.trim()).filter(Boolean)) {
      const pk = raw.match(/^primary\s+key\s*\(([^)]+)\)/i), fk = raw.match(/^foreign\s+key\s*\(\s*["`]?(\w+)["`]?\s*\)\s*references\s+["`]?(\w+)["`]?\s*\(\s*["`]?(\w+)/i);
      if (pk) pk[1].split(",").forEach((n) => { const c = cols.find((x) => x.name === n.trim().replace(/["`]/g, "")); if (c) { c.pk = true; c.nullable = false; } });
      else if (fk) { const c = cols.find((x) => x.name === fk[1]); if (c) c.ref = `${fk[2]}.${fk[3]}`; }
      else if (!/^(constraint|unique|check|index|key)\b/i.test(raw)) {
        const d = raw.match(/^["`]?(\w+)["`]?\s+([\w]+(?:\([\d,\s]+\))?)(.*)$/is); if (!d) continue;
        const rest = d[3], ref = rest.match(/references\s+["`]?(\w+)["`]?\s*\(\s*["`]?(\w+)/i), ispk = /primary\s+key/i.test(rest);
        cols.push({ name: d[1], type: d[2].toLowerCase(), pk: ispk, nullable: !ispk && !/not\s+null/i.test(rest), unique: /\bunique\b/i.test(rest), ref: ref ? `${ref[1]}.${ref[2]}` : "" });
      }
    }
    out.push({ name: m[1].split(".").pop()!, cols });
  }
  return out;
}
export function toSql(tables: Table[]) {
  const issues: string[] = [];
  const sql = tables.map((t) => {
    const lines = t.cols.filter((c) => c.name.trim()).map((c) => `  ${id(c.name)} ${c.type}${c.nullable && !c.pk ? "" : " NOT NULL"}${c.unique && !c.pk ? " UNIQUE" : ""}`);
    const pks = t.cols.filter((c) => c.pk && c.name.trim()).map((c) => id(c.name));
    if (!pks.length) issues.push(`${t.name || "(unnamed)"} has no primary key.`);
    if (pks.length) lines.push(`  PRIMARY KEY (${pks.join(", ")})`);
    t.cols.filter((c) => c.ref).forEach((c) => {
      const [rt, rc] = c.ref.split(".");
      if (!tables.some((x) => id(x.name) === rt && x.cols.some((y) => id(y.name) === rc))) issues.push(`${t.name}.${c.name} references ${c.ref}, which does not exist.`);
      else lines.push(`  FOREIGN KEY (${id(c.name)}) REFERENCES ${rt}(${rc})`);
    });
    return `CREATE TABLE ${id(t.name || "unnamed")} (\n${lines.join(",\n")}\n);`;
  }).join("\n\n");
  return { sql, issues };
}

export function toMermaidEr(tables: Table[]): string {
  const known = new Set(tables.map((t) => id(t.name || "unnamed")));
  const out = ["erDiagram"];
  for (const t of tables) {
    const n = id(t.name || "unnamed"), cols = t.cols.filter((c) => c.name.trim());
    if (!cols.length) { out.push(`  ${n}`); continue; }
    out.push(`  ${n} {`);
    for (const c of cols) out.push(`    ${c.type.replace(/\(.*\)/, "").replace(/[^a-z0-9_]/gi, "") || "text"} ${id(c.name)}${c.pk ? " PK" : c.ref ? " FK" : c.unique ? " UK" : ""}`);
    out.push("  }");
  }
  for (const t of tables) for (const c of t.cols) {
    const rt = c.ref.split(".")[0];
    if (c.ref && known.has(rt)) out.push(`  ${rt} ${c.nullable ? "|o" : "||"}--o{ ${id(t.name || "unnamed")} : "${id(c.name)}"`);
  }
  return out.join("\n");
}
