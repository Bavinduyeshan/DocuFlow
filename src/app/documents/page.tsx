"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Search,
  Trash2,
  FolderOpen,
  RefreshCw,
  Loader2,
} from "lucide-react";
import NewDocumentButton from "@/components/NewDocumentButton";
type D = { id: string; title: string; updated_at: string };
export default function Documents() {
  const [docs, setDocs] = useState<D[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/documents");
      if (!response.ok)
        throw new Error("Your documents couldn’t load. Please try again.");
      setDocs(await response.json());
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Your documents couldn’t load. Please try again.",
      );
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  async function remove(id: string) {
    if (!confirm("Delete this document and its history?")) return;
    setDeleting(id);
    setError("");
    try {
      const response = await fetch(`/api/documents/${id}`, {
        method: "DELETE",
      });
      if (!response.ok)
        throw new Error("Couldn’t delete this document. Please try again.");
      await load();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Couldn’t delete this document.",
      );
    } finally {
      setDeleting(null);
    }
  }
  const visible = docs?.filter((doc) =>
    doc.title.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="studio-page">
      <header className="studio-heading">
        <div>
          <div className="studio-eyebrow">A HOME FOR YOUR WORDS</div>
          <h1>Your documents.</h1>
          <p>
            From the first thought to the final draft. Keep it all together.
          </p>
        </div>
        <NewDocumentButton />
      </header>
      <div className="documents-toolbar">
        <label className="documents-search">
          <Search size={15} />
          <input
            aria-label="Search documents"
            placeholder="Find a document…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <span className="documents-count">{docs?.length ?? 0} documents</span>
      </div>
      {error && (
        <div
          role="alert"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          {error}
          <button
            className="inline-flex items-center gap-2"
            onClick={() => {
              setError("");
              load();
            }}
          >
            <RefreshCw size={13} /> Try again
          </button>
        </div>
      )}
      <section className="studio-card">
        <div className="document-list-header">
          <span>DOCUMENT NAME</span>
          <span>LAST EDITED</span>
          <span className="sr-only">Actions</span>
        </div>
        {!error && docs === null && (
          <div className="empty-files" role="status">
            <Loader2 size={25} className="animate-spin" />
            <p>Finding your documents…</p>
          </div>
        )}
        {!error && visible?.length === 0 && (
          <div className="empty-files">
            <span className="empty-files-icon">
              <FolderOpen size={26} />
            </span>
            <h3>
              {query
                ? "No documents match your search."
                : "A blank page is a good beginning."}
            </h3>
            <p>
              {query
                ? "Try another word or clear your search."
                : "Create your first document and give your next idea a home."}
            </p>
            {!query && (
              <div className="mt-5">
                <NewDocumentButton />
              </div>
            )}
          </div>
        )}
        {visible?.map((doc) => (
          <div key={doc.id} className="document-row">
            <Link href={`/documents/${doc.id}`}>
              <span className="tool-icon tone-violet">
                <FileText size={20} />
              </span>
              <div className="min-w-0">
                <h2>{doc.title || "Untitled document"}</h2>
                <p>Document · Ready to pick up where you left off</p>
              </div>
            </Link>
            <time dateTime={doc.updated_at}>
              {new Date(doc.updated_at).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </time>
            <button
              aria-label={`Delete ${doc.title || "Untitled document"}`}
              disabled={deleting === doc.id}
              onClick={() => remove(doc.id)}
              className="icon-button hover:!text-red-600"
            >
              {deleting === doc.id ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Trash2 size={15} />
              )}
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}
