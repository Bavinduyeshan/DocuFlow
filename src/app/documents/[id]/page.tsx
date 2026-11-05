"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Table from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
type V = { id: string; version: number; created_at: string };
const H = { "Content-Type": "application/json" };
export default function DocEditor() {
  const { id } = useParams<{ id: string }>();
  const [title, setTitle] = useState(""); const [status, setStatus] = useState("Loading…"); const [versions, setVersions] = useState<V[] | null>(null);
  const version = useRef(0), loaded = useRef(false), timer = useRef<ReturnType<typeof setTimeout>>(undefined), titleRef = useRef("");
  const editor = useEditor({ immediatelyRender: false, extensions: [StarterKit, Link.configure({ openOnClick: false, protocols: ["mailto"] }), Table.configure({ resizable: false }), TableRow, TableCell, TableHeader], onUpdate: () => schedule() });
  const save = useCallback(async () => {
    if (!editor || !loaded.current) return; setStatus("Saving…");
    const r = await fetch(`/api/documents/${id}`, { method: "PUT", headers: H, body: JSON.stringify({ title: titleRef.current.trim() || "Untitled document", content: editor.getJSON(), baseVersion: version.current }) }); const d = await r.json();
    if (r.ok) { version.current = d.version; setStatus("Saved"); } else setStatus(r.status === 409 ? "Conflict: reload to see the latest version" : d.error ?? "Could not save");
  }, [editor, id]);
  function schedule() { if (!loaded.current) return; setStatus("Unsaved changes"); clearTimeout(timer.current); timer.current = setTimeout(save, 1500); }
  const open = useCallback(async () => { if (!editor) return; const r = await fetch(`/api/documents/${id}`); const d = await r.json(); if (!r.ok) { setStatus(d.error); return; } loaded.current = false; editor.commands.setContent(d.content, false); setTitle(d.title); titleRef.current = d.title; version.current = d.version; loaded.current = true; setStatus("Saved"); }, [editor, id]);
  useEffect(() => { open(); }, [open]); useEffect(() => () => clearTimeout(timer.current), []);
  async function history() { const r = await fetch(`/api/documents/${id}/versions`); setVersions(r.ok ? await r.json() : []); }
  async function restore(versionId: string) { if (!confirm("Restore this version? Your current text is kept in the history.")) return; await fetch(`/api/documents/${id}/versions`, { method: "POST", headers: H, body: JSON.stringify({ versionId }) }); await open(); history(); }
  function link() { const url = window.prompt("Link address (https://…)"); if (!url) return; if (!/^(https?:\/\/|mailto:)/i.test(url)) { setStatus("Links must start with http://, https:// or mailto:"); return; } editor?.chain().focus().setLink({ href: url }).run(); }
  const b = (label: string, on: () => void, active = false) => <button key={label} type="button" aria-label={label} aria-pressed={active} onClick={on} className={`rounded px-2 py-1 text-sm ${active ? "bg-indigo-100 text-brand" : "hover:bg-slate-100"}`}>{label}</button>;
  const c = () => editor!.chain().focus();
  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <div className="flex flex-wrap items-center gap-3"><input aria-label="Title" value={title} maxLength={200} onChange={(e) => { setTitle(e.target.value); titleRef.current = e.target.value; schedule(); }} className="min-w-0 flex-1 rounded-lg border bg-white px-3 py-2 text-xl font-semibold text-ink" />
        <span role="status" className="text-sm text-slate-500">{status}</span>
        <a href={`/api/documents/${id}/export?format=md`} className="rounded-lg border px-3 py-2 text-sm">Markdown</a><a href={`/api/documents/${id}/export?format=docx`} className="rounded-lg border px-3 py-2 text-sm">Word</a>
        <button onClick={history} className="rounded-lg border px-3 py-2 text-sm">History</button></div>
      {editor && <div role="toolbar" aria-label="Formatting" className="flex flex-wrap gap-1 rounded-lg border bg-white p-1">
        {b("Bold", () => c().toggleBold().run(), editor.isActive("bold"))}{b("Italic", () => c().toggleItalic().run(), editor.isActive("italic"))}{b("H1", () => c().toggleHeading({ level: 1 }).run(), editor.isActive("heading", { level: 1 }))}{b("H2", () => c().toggleHeading({ level: 2 }).run(), editor.isActive("heading", { level: 2 }))}
        {b("Bullets", () => c().toggleBulletList().run(), editor.isActive("bulletList"))}{b("Numbers", () => c().toggleOrderedList().run(), editor.isActive("orderedList"))}{b("Quote", () => c().toggleBlockquote().run())}{b("Code", () => c().toggleCodeBlock().run())}
        {b("Link", link)}{b("Table", () => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())}{b("Undo", () => c().undo().run())}{b("Redo", () => c().redo().run())}</div>}
      <div className="rounded-xl border bg-white"><EditorContent editor={editor} /></div>
      {versions && (<section className="rounded-xl border bg-white"><h2 className="border-b p-3 font-semibold text-ink">History</h2>{versions.length === 0 && <p className="p-3 text-sm text-slate-500">No earlier versions yet. They are saved as you edit.</p>}
        {versions.map((v) => <div key={v.id} className="flex items-center justify-between border-b p-3 text-sm last:border-0"><span>Version {v.version} · {new Date(v.created_at).toLocaleString()}</span><button onClick={() => restore(v.id)} className="text-brand">Restore</button></div>)}</section>)}
    </div>
  );
}
