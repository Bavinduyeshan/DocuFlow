"use client";
import { useState } from "react";
const OPS: Record<string, { label: string; help: string; fields: string[] }> = {
  merge: {
    label: "Merge PDFs",
    help: "Combine two or more PDFs, in the order you pick them.",
    fields: [],
  },
  extract: {
    label: "Extract pages",
    help: "Keep only some pages, for example 1-3,5.",
    fields: ["pages"],
  },
  delete: {
    label: "Delete pages",
    help: "Remove pages, for example 2,4-6.",
    fields: ["pages"],
  },
  rotate: {
    label: "Rotate pages",
    help: "Leave pages empty to rotate every page.",
    fields: ["pages", "degrees"],
  },
  reorder: {
    label: "Reorder pages",
    help: "List every page in the new order, for example 3,1,2.",
    fields: ["pages"],
  },
  numbers: {
    label: "Add page numbers",
    help: "Adds 1 / N at the bottom of each page.",
    fields: [],
  },
  watermark: {
    label: "Add watermark",
    help: "Diagonal text across every page.",
    fields: ["text"],
  },
  metadata: {
    label: "Edit properties",
    help: "Set the title and author.",
    fields: ["title", "author"],
  },
};
export default function PdfTools() {
  const [op, setOp] = useState("merge");
  const [files, setFiles] = useState<File[]>([]);
  const [v, setV] = useState<Record<string, string>>({ degrees: "90" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ url: string; name: string } | null>(
    null,
  );
  async function run() {
    setBusy(true);
    setError("");
    setResult(null);
    const fd = new FormData();
    fd.append("operation", op);
    files.forEach((f) => fd.append("file", f));
    OPS[op].fields.forEach((k) => fd.append(k, v[k] ?? ""));
    const r = await fetch("/api/pdf", { method: "POST", body: fd });
    if (r.ok)
      setResult({
        url: URL.createObjectURL(await r.blob()),
        name: `${op}.pdf`,
      });
    else setError((await r.json()).error ?? "Something went wrong.");
    setBusy(false);
  }
  const inp = "mt-1 w-full rounded-lg border px-3 py-2 text-sm";
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header className="studio-heading">
        <div>
          <div className="studio-eyebrow">EVERY PAGE, IN ITS PLACE</div>
          <h1>PDF tools</h1>
          <p>Combine, organize, and put the finishing touches on your PDFs.</p>
        </div>
      </header>
      <div className="space-y-4 rounded-xl border bg-white p-6">
        <label className="block text-sm font-medium">
          Operation
          <select
            aria-label="Operation"
            value={op}
            onChange={(e) => {
              setOp(e.target.value);
              setResult(null);
              setError("");
            }}
            className={inp}
          >
            {Object.entries(OPS).map(([k, o]) => (
              <option key={k} value={k}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <p className="text-sm text-slate-500">{OPS[op].help}</p>
        <label className="block text-sm font-medium">
          {op === "merge" ? "PDF files" : "PDF file"}
          <input
            aria-label="PDF files"
            type="file"
            accept="application/pdf"
            multiple={op === "merge"}
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
            className={inp}
          />
        </label>
        {OPS[op].fields.map((k) =>
          k === "degrees" ? (
            <label key={k} className="block text-sm font-medium">
              Degrees
              <select
                aria-label="Degrees"
                value={v.degrees}
                onChange={(e) => setV({ ...v, degrees: e.target.value })}
                className={inp}
              >
                {["90", "180", "270"].map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </label>
          ) : (
            <label key={k} className="block text-sm font-medium capitalize">
              {k}
              <input
                aria-label={k}
                value={v[k] ?? ""}
                onChange={(e) => setV({ ...v, [k]: e.target.value })}
                className={inp}
              />
            </label>
          ),
        )}
        <button
          onClick={run}
          disabled={busy || !files.length}
          className="w-full rounded-lg bg-brand py-2.5 font-medium text-white disabled:opacity-50"
        >
          {busy ? "Working…" : "Run"}
        </button>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        {result && (
          <a
            href={result.url}
            download={result.name}
            className="block rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-center text-sm font-medium text-emerald-800"
          >
            Download {result.name}
          </a>
        )}
        <p className="text-xs text-slate-500">
          Protect, unlock, compress and OCR are not available here yet. Files
          are processed in memory and not stored.
        </p>
      </div>
    </div>
  );
}
