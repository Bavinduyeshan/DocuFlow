"use client";
import { useCollab } from "@/lib/useCollab";
import { CollabBar, CollabAlerts } from "@/components/CollabBar";
import { useEffect, useMemo, useState } from "react";
import { type Col, type Table, id, parseSql, toSql, toMermaidEr } from "@/lib/erd";
import { ERD_TEMPLATES } from "@/lib/templates";
import MermaidView from "@/components/MermaidView";
const TYPES = ["uuid", "text", "varchar(255)", "integer", "bigint", "boolean", "numeric(12,2)", "timestamptz", "jsonb"];
const blank = (): Col => ({ name: "", type: "text", pk: false, nullable: true, unique: false, ref: "" });
const initial: Table[] = [
  { name: "patients", cols: [{ ...blank(), name: "id", type: "uuid", pk: true, nullable: false }, { ...blank(), name: "full_name", nullable: false }] },
  { name: "appointments", cols: [{ ...blank(), name: "id", type: "uuid", pk: true, nullable: false }, { ...blank(), name: "patient_id", type: "uuid", nullable: false, ref: "patients.id" }, { ...blank(), name: "starts_at", type: "timestamptz", nullable: false }] },
];
export default function Erd() {
  const [tables, setTables] = useState(initial); const [copied, setCopied] = useState(false);
  const { sql, issues } = useMemo(() => toSql(tables), [tables]);
  const er = useMemo(() => toMermaidEr(tables), [tables]);
  const [msg, setMsg] = useState(""); const [ddl, setDdl] = useState("");
  const doImport = () => { const t = parseSql(ddl); if (t.length) { setTables(t); setMsg(`Imported ${t.length} table(s).`); } else setMsg("No CREATE TABLE statements found."); };
  const collab = useCollab("erd", (gr) => gr?.tables && setTables(gr.tables));
  useEffect(() => { const t = new URLSearchParams(window.location.search).get("template"); if (t && ERD_TEMPLATES[t]) setTables(ERD_TEMPLATES[t]); }, []);
  const save = () => collab.save({ tables });
  const upTable = (i: number, p: Partial<Table>) => setTables((t) => t.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const upCol = (i: number, j: number, p: Partial<Col>) => upTable(i, { cols: tables[i].cols.map((c, k) => (k === j ? { ...c, ...p } : c)) });
  const refs = tables.flatMap((t) => t.cols.filter((c) => c.name).map((c) => `${id(t.name)}.${id(c.name)}`));
  const inp = "rounded-lg border px-2 py-1.5 text-sm";
  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold text-ink">ERD designer</h1><CollabBar collab={collab} /><span aria-live="polite" className="text-sm text-slate-500">{msg}</span><button onClick={save} disabled={collab.doc?.canEdit === false} className="rounded-lg border px-4 py-2 text-sm disabled:opacity-50">Save</button>
        <button onClick={() => setTables([...tables, { name: `table_${tables.length + 1}`, cols: [{ ...blank(), name: "id", type: "uuid", pk: true, nullable: false }] }])} className="rounded-lg bg-brand px-4 py-2 text-sm text-white">Add table</button></div>
      <CollabAlerts collab={collab} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          {tables.map((t, i) => (
            <div key={i} className="rounded-xl border bg-white p-4">
              <div className="mb-3 flex gap-2"><input aria-label="Table name" value={t.name} onChange={(e) => upTable(i, { name: e.target.value })} className={`${inp} flex-1 font-semibold`} />
                <button onClick={() => setTables(tables.filter((_, k) => k !== i))} className="text-sm text-slate-500 hover:text-red-600">Delete</button></div>
              {t.cols.map((c, j) => (
                <div key={j} className="mb-2 flex flex-wrap items-center gap-2">
                  <input aria-label="Column name" placeholder="column" value={c.name} onChange={(e) => upCol(i, j, { name: e.target.value })} className={`${inp} w-32`} />
                  <select aria-label="Type" value={c.type} onChange={(e) => upCol(i, j, { type: e.target.value })} className={inp}>{(TYPES.includes(c.type) ? TYPES : [...TYPES, c.type]).map((x) => <option key={x}>{x}</option>)}</select>
                  <select aria-label="References" value={c.ref} onChange={(e) => upCol(i, j, { ref: e.target.value })} className={inp}><option value="">no FK</option>{refs.filter((r) => !r.startsWith(id(t.name) + ".")).map((r) => <option key={r}>{r}</option>)}</select>
                  {(["pk", "nullable", "unique"] as const).map((f) => <label key={f} className="text-xs"><input type="checkbox" checked={c[f]} onChange={(e) => upCol(i, j, { [f]: e.target.checked })} /> {f}</label>)}
                  <button aria-label="Remove column" onClick={() => upTable(i, { cols: t.cols.filter((_, k) => k !== j) })}>✕</button>
                </div>))}
              <button onClick={() => upTable(i, { cols: [...t.cols, blank()] })} className="text-sm text-brand">+ Add column</button>
            </div>))}
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between"><h2 className="font-semibold text-ink">PostgreSQL DDL</h2>
            <button onClick={async () => { await navigator.clipboard.writeText(sql); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="rounded-lg border px-3 py-1.5 text-sm">{copied ? "Copied" : "Copy SQL"}</button></div>
          <pre className="overflow-auto rounded-xl bg-slate-900 p-4 text-sm text-slate-100">{sql}</pre>
          <h2 className="font-semibold text-ink">Diagram</h2>
          <MermaidView source={er} />
          <div className={`rounded-lg p-3 text-sm ${issues.length ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-800"}`}>{issues.length ? issues.map((x) => <p key={x}>{x}</p>) : "Schema looks consistent."}</div>
          <details className="rounded-xl border bg-white p-3"><summary className="cursor-pointer text-sm font-medium text-ink">Import from SQL DDL</summary><textarea aria-label="SQL DDL" value={ddl} onChange={(e) => setDdl(e.target.value)} placeholder="CREATE TABLE ..." className="mt-2 h-32 w-full rounded-lg border p-2 font-mono text-xs" /><button onClick={doImport} className="mt-2 rounded-lg border px-3 py-1.5 text-sm">Import (replaces current tables)</button></details>
          <p className="text-xs text-slate-500">Review generated SQL before running it. Nothing here is executed against your database.</p>
        </div>
      </div>
    </div>
  );
}
