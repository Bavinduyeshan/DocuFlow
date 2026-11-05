"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  CheckCircle2,
  FileText,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
type Job = {
  id: string;
  file_name: string;
  source_fmt: string;
  target_fmt: string;
  size_bytes: number;
  status: string;
  progress: number;
  error?: string;
};
const targets = [
  "pdf",
  "docx",
  "md",
  "txt",
  "html",
  "png",
  "xlsx",
  "pptx",
  "zip",
];
const mb = (n: number) => `${(n / 1048576).toFixed(1)} MB`;
export default function Converter() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [target, setTarget] = useState("pdf");
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/conversions");
      if (!response.ok)
        throw new Error(
          "Your conversion history couldn’t load. Please try again.",
        );
      const data = await response.json();
      if (!Array.isArray(data))
        throw new Error("Your conversion history couldn’t load.");
      setJobs(data);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Your conversion history couldn’t load.",
      );
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, [load]);
  async function add(files: FileList | null) {
    if (uploading || !files?.length) return;
    setError("");
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        if (file.size > 100 * 1048576) {
          setError(`${file.name} is too large. Choose a file under 100 MB.`);
          continue;
        }
        const data = new FormData();
        data.append("file", file);
        data.append("target", target);
        const response = await fetch("/api/conversions", {
          method: "POST",
          body: data,
        });
        if (!response.ok)
          setError(
            `${file.name}: ${(await response.json()).error ?? "Upload failed. Please try again."}`,
          );
      }
      await load();
    } catch {
      setError(
        "The upload couldn’t finish. Check your connection and try again.",
      );
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  }
  async function act(id: string, body?: object) {
    setActing(id);
    setError("");
    try {
      const response = await fetch(
        `/api/conversions/${id}`,
        body
          ? {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            }
          : { method: "DELETE" },
      );
      if (!response.ok)
        throw new Error("Couldn’t update this conversion. Please try again.");
      await load();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Couldn’t update this conversion.",
      );
    } finally {
      setActing(null);
    }
  }
  return (
    <div className="studio-page">
      <header className="studio-heading">
        <div>
          <div className="studio-eyebrow">A NEW FORMAT. A FRESH START.</div>
          <h1>Document converter.</h1>
          <p>
            Your work, in the format you need. Drop in a file and we’ll take it
            from here.
          </p>
        </div>
        <span className="tool-icon tone-blue">
          <RefreshCw size={21} />
        </span>
      </header>
      <section>
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDrag(false);
            add(event.dataTransfer.files);
          }}
          className={`converter-dropzone ${drag ? "dragging" : ""}`}
          aria-busy={uploading}
        >
          <span className="upload-symbol">
            {uploading ? (
              <Loader2 className="animate-spin" size={27} />
            ) : (
              <UploadCloud size={27} strokeWidth={1.5} />
            )}
          </span>
          <h2>
            {uploading
              ? "Making room for your files…"
              : "Drop your files. Find your flow."}
          </h2>
          <p>
            PDF, DOCX, XLSX, PPTX, CSV, Markdown, and images.
            <br />
            Up to 100 MB per file. Add a few at once.
          </p>
          <button
            className="button-primary mt-5"
            disabled={uploading}
            onClick={() => input.current?.click()}
          >
            <UploadCloud size={14} />
            {uploading ? "Uploading…" : "Browse files"}
          </button>
          <input
            ref={input}
            type="file"
            multiple
            hidden
            aria-label="Choose files to convert"
            disabled={uploading}
            onChange={(event) => add(event.target.files)}
          />
        </div>
        <div className="converter-options">
          <label>
            Convert to
            <select
              aria-label="Output format"
              value={target}
              disabled={uploading}
              onChange={(event) => setTarget(event.target.value)}
            >
              {targets.map((format) => (
                <option key={format}>{format}</option>
              ))}
            </select>
          </label>
          <span className="converter-support">
            <ShieldCheck size={13} /> Format support depends on the source file.
          </span>
        </div>
      </section>
      {error && (
        <div
          role="alert"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-100 bg-red-50 p-4 text-xs text-red-700"
        >
          <span>{error}</span>
          <button
            onClick={() => {
              setError("");
              load();
            }}
            className="inline-flex items-center gap-2"
          >
            <RefreshCw size={13} />
            Try again
          </button>
        </div>
      )}
      <section className="studio-card">
        <div className="panel-heading">
          <div>
            <h2>
              Conversion history{" "}
              <span className="ml-1 text-slate-400">{jobs.length}</span>
            </h2>
            <p>Every file. Every step. All in one place.</p>
          </div>
          <span className="converter-support">
            <CheckCircle2 size={12} /> Refreshes automatically
          </span>
        </div>
        {loading ? (
          <div role="status" className="empty-files">
            <Loader2 className="animate-spin" size={24} />
            <p>Loading your files…</p>
          </div>
        ) : jobs.length === 0 ? (
          <div className="empty-files">
            <span className="empty-files-icon">
              <FileText size={26} />
            </span>
            <h3>Your first conversion is a drop away.</h3>
            <p>
              Add a file above to get started. We’ll show its progress and
              download link here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="pipeline-table converter-table">
              <thead>
                <tr>
                  <th>FILE NAME</th>
                  <th>OUTPUT</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td>
                      <span className="row-file-icon">
                        <FileText size={18} />
                      </span>
                      <span className="file-name">
                        <strong>{job.file_name}</strong>
                        <small>{mb(Number(job.size_bytes))}</small>
                        {["queued", "processing"].includes(job.status) && (
                          <span className="converter-status-progress">
                            <span
                              style={{
                                width: `${Math.min(100, Math.max(0, job.progress))}%`,
                              }}
                            />
                          </span>
                        )}
                        {job.status === "failed" && job.error && (
                          <span className="mt-2 block max-w-64 text-xs text-red-600">
                            {job.error}
                          </span>
                        )}
                      </span>
                    </td>
                    <td>
                      <span className="format-label">
                        {job.target_fmt.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <span className={`job-status status-${job.status}`}>
                        {job.status === "processing" && (
                          <Loader2 size={11} className="animate-spin" />
                        )}
                        {job.status}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        {job.status === "completed" && (
                          <a
                            href={`/api/conversions/${job.id}/download`}
                            className="icon-button"
                            aria-label={`Download ${job.file_name}`}
                          >
                            <ArrowDownToLine size={16} />
                          </a>
                        )}
                        {["queued", "processing"].includes(job.status) && (
                          <button
                            className="icon-button"
                            disabled={acting === job.id}
                            aria-label={`Cancel ${job.file_name}`}
                            onClick={() => act(job.id, { status: "cancelled" })}
                          >
                            <X size={16} />
                          </button>
                        )}
                        <button
                          className="icon-button"
                          disabled={acting === job.id}
                          aria-label={`Delete ${job.file_name}`}
                          onClick={() => act(job.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
