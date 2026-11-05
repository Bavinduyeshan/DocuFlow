"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FileText,
  Files,
  FolderOpen,
  GitBranch,
  Loader2,
  Plus,
  Repeat2,
  Search,
  Sparkles,
  TerminalSquare,
  UploadCloud,
  Workflow,
  XCircle,
} from "lucide-react";
import NewDocumentButton from "./NewDocumentButton";

export type DashboardJob = {
  id: string;
  file_name: string;
  target_fmt: string;
  source_fmt?: string;
  status: string;
  progress: number;
  created_at?: string | Date;
  size_bytes?: number | string;
};
const tools = [
  {
    title: "Document editor",
    description: "A blank page. Endless possibilities.",
    href: "/documents",
    icon: FileText,
    color: "violet",
  },
  {
    title: "File converter",
    description: "New formats. Same great work.",
    href: "/converter",
    icon: Repeat2,
    color: "blue",
  },
  {
    title: "PDF tools",
    description: "Bring every page into place.",
    href: "/pdf-tools",
    icon: Files,
    color: "rose",
  },
  {
    title: "Diagram studio",
    description: "Make the complex feel simple.",
    href: "/diagrams",
    icon: Workflow,
    color: "amber",
  },
  {
    title: "Engineering studio",
    description: "Your next system starts here.",
    href: "/engineering",
    icon: TerminalSquare,
    color: "teal",
  },
  {
    title: "ERD designer",
    description: "Give your data a clear structure.",
    href: "/erd",
    icon: GitBranch,
    color: "indigo",
  },
];
const templates = [
  {
    title: "Flowchart",
    description: "Connect the dots in your next process",
    href: "/diagrams?new=1&template=Flowchart",
    type: "flow",
  },
  {
    title: "Sequence",
    description: "Bring every interaction into focus",
    href: "/diagrams?new=1&template=Sequence%20%28UML%29",
    type: "sequence",
  },
  {
    title: "E-commerce",
    description: "A head start on your data model",
    href: "/erd?new=1&template=E-commerce",
    type: "erd",
  },
];

function TemplateSketch({ type }: { type: string }) {
  return (
    <svg viewBox="0 0 140 80" fill="none" aria-hidden="true">
      {type === "flow" ? (
        <>
          <path
            d="M70 21v17m0 0H30v20m40-20h40v20"
            stroke="#ada2dd"
            strokeWidth="1.5"
          />
          <rect
            x="45"
            y="6"
            width="50"
            height="17"
            rx="4"
            fill="#e4dcfb"
            stroke="#c0afe8"
          />
          <rect
            x="10"
            y="55"
            width="40"
            height="17"
            rx="4"
            fill="white"
            stroke="#c0afe8"
          />
          <rect
            x="90"
            y="55"
            width="40"
            height="17"
            rx="4"
            fill="white"
            stroke="#c0afe8"
          />
        </>
      ) : type === "sequence" ? (
        <>
          <path
            d="M28 22v50m42-50v50m42-50v50"
            stroke="#9bafcb"
            strokeDasharray="3 3"
          />
          <path d="M29 36h40m1 19h41" stroke="#749ac8" strokeWidth="1.5" />
          <path
            d="m64 32 5 4-5 4m42 11 5 4-5 4"
            stroke="#749ac8"
            strokeWidth="1.5"
          />
          {[12, 54, 96].map((x) => (
            <rect
              key={x}
              x={x}
              y="8"
              width="32"
              height="17"
              rx="4"
              fill="#e2ecf9"
              stroke="#a8bfdb"
            />
          ))}
        </>
      ) : (
        <>
          <path d="M50 37h40" stroke="#8cafaa" strokeWidth="1.5" />
          {[8, 83].map((x) => (
            <g key={x}>
              <rect
                x={x}
                y="12"
                width="49"
                height="54"
                rx="4"
                fill="white"
                stroke="#adcdc3"
              />
              <path d={`M${x} 28h49`} stroke="#adcdc3" />
              <path
                d={`M${x + 9} 39h28m-28 10h20m-20 9h25`}
                stroke="#c1d6cf"
                strokeWidth="2.5"
              />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

function Status({ status }: { status: string }) {
  const Icon =
    status === "completed"
      ? CheckCircle2
      : status === "processing"
        ? Loader2
        : status === "failed"
          ? XCircle
          : Clock3;
  return (
    <span className={`job-status status-${status}`}>
      <Icon
        size={12}
        className={status === "processing" ? "animate-spin" : ""}
      />
      {status === "queued" ? "In queue" : status}
    </span>
  );
}

export default function DashboardView({
  jobs,
  name = "",
  loadError = false,
}: {
  jobs: DashboardJob[];
  name?: string;
  loadError?: boolean;
}) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const firstName = name.trim().split(" ")[0];
  const count = useMemo(
    () => ({
      completed: jobs.filter((j) => j.status === "completed").length,
      active: jobs.filter((j) => ["queued", "processing"].includes(j.status))
        .length,
    }),
    [jobs],
  );
  const visible = jobs.filter(
    (job) =>
      (filter === "all" ||
        (filter === "active"
          ? ["queued", "processing"].includes(job.status)
          : job.status === filter)) &&
      job.file_name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="dashboard-page">
      <header className="dashboard-heading">
        <div>
          <p className="page-eyebrow">
            <span /> YOUR WORKSPACE, IN FLOW
          </p>
          <h1>
            {firstName
              ? `Good to see you, ${firstName}.`
              : "Make space for your best work."}
            <span className="greeting-spark">✳</span>
          </h1>
          <p>Your documents, diagrams, and next big ideas. All right here.</p>
        </div>
        <NewDocumentButton />
      </header>
      <section className="dashboard-hero">
        <div className="hero-copy">
          <span className="hero-label">
            <Sparkles size={13} /> LESS FRICTION. MORE FLOW.
          </span>
          <h2>
            Big ideas deserve
            <br />a simpler workspace.
          </h2>
          <p>
            Write it. Convert it. Map it out.
            <br />
            Everything you need to move your work forward.
          </p>
          <Link href="/converter" className="button-primary mt-5">
            <UploadCloud size={16} /> Convert a file{" "}
            <ArrowRight size={15} className="ml-3" />
          </Link>
        </div>
        <div className="document-illustration" aria-hidden="true">
          <div className="illustration-orbit" />
          <div className="illustrated-page back-page">
            <span />
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="illustrated-page front-page">
            <div className="illustrated-file-icon">
              <FileText size={28} />
            </div>
            <strong>A fresh perspective.</strong>
            <i />
            <i />
            <i className="short-line" />
            <div className="illustrated-page-footer">
              <span /> Ready for what’s next.
            </div>
          </div>
          <div className="floating-format format-docx">DOCX</div>
          <div className="floating-format format-pdf">PDF</div>
          <div className="illustration-check">
            <Check size={17} />
          </div>
          <div className="illustration-star">✳</div>
        </div>
        <span className="hero-corner-note">
          FROM FIRST DRAFT TO WHAT’S NEXT ↗
        </span>
      </section>
      <section className="quick-tools-section">
        <div className="section-title-row">
          <h2>Your everyday toolkit</h2>
          <span>One workspace. More possibilities.</span>
        </div>
        <div className="quick-tools">
          {tools.map(({ title, description, href, icon: Icon, color }) => (
            <Link key={href} href={href} className="tool-card">
              <span className={`tool-icon tone-${color}`}>
                <Icon size={21} strokeWidth={1.7} />
              </span>
              <ArrowUpRight size={13} className="tool-arrow" />
              <h3>{title}</h3>
              <p>{description}</p>
            </Link>
          ))}
        </div>
      </section>
      <div className="dashboard-lower">
        <section className="recent-panel">
          <div className="panel-heading">
            <div>
              <h2>Recent conversions</h2>
              <p>A little overview of what’s moving.</p>
            </div>
            <Link href="/converter" className="small-link">
              View all <ArrowRight size={13} />
            </Link>
          </div>
          <div className="pipeline-summary">
            <span>
              <i className="summary-dot" />
              {jobs.length} recent files
            </span>
            <span>
              <i className="summary-dot complete" />
              {count.completed} completed
            </span>
            <span>
              <i className="summary-dot working" />
              {count.active} in progress
            </span>
          </div>
          <div className="pipeline-toolbar">
            <div
              className="filter-tabs"
              role="group"
              aria-label="Filter conversions"
            >
              {[
                ["all", "All files"],
                ["active", "In progress"],
                ["completed", "Completed"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setFilter(value)}
                  aria-pressed={filter === value}
                  className={filter === value ? "selected" : ""}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="pipeline-search">
              <Search size={14} />
              <input
                aria-label="Search conversions"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find a file…"
              />
            </label>
          </div>
          {loadError ? (
            <div className="empty-files" role="status">
              <XCircle size={30} />
              <h3>Your recent files couldn’t load.</h3>
              <p>Refresh the page to try again, or open the converter.</p>
              <Link href="/converter" className="small-link">
                Open converter <ArrowRight size={14} />
              </Link>
            </div>
          ) : visible.length ? (
            <div className="pipeline-table-wrap">
              <table className="pipeline-table">
                <thead>
                  <tr>
                    <th>FILE NAME</th>
                    <th>FORMAT</th>
                    <th>STATUS</th>
                    <th>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((job) => (
                    <tr key={job.id}>
                      <td>
                        <span
                          className={`row-file-icon ${job.target_fmt === "pdf" ? "file-pdf" : ""}`}
                        >
                          <FileText size={18} />
                        </span>
                        <span className="file-name">
                          <strong title={job.file_name}>{job.file_name}</strong>
                          <small>
                            {job.size_bytes
                              ? `${(Number(job.size_bytes) / 1048576).toFixed(1)} MB`
                              : "Document conversion"}
                            {job.status === "processing" && (
                              <span className="inline-progress">
                                <span
                                  style={{
                                    width: `${Math.min(100, Math.max(0, Number(job.progress) || 0))}%`,
                                  }}
                                />
                              </span>
                            )}
                          </small>
                        </span>
                      </td>
                      <td>
                        <span className="format-label">
                          {job.target_fmt.toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <Status status={job.status} />
                      </td>
                      <td>
                        {job.status === "completed" ? (
                          <a
                            href={`/api/conversions/${job.id}/download`}
                            aria-label={`Download ${job.file_name}`}
                            className="icon-button"
                          >
                            <ArrowDownToLine size={15} />
                          </a>
                        ) : (
                          <Link
                            href="/converter"
                            aria-label={`View ${job.file_name}`}
                            className="icon-button"
                          >
                            <ChevronRight size={15} />
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-files">
              <span className="empty-files-icon">
                <FolderOpen size={26} strokeWidth={1.5} />
              </span>
              <h3>
                {jobs.length
                  ? "No files match this view."
                  : "Your next great document starts here."}
              </h3>
              <p>
                {jobs.length
                  ? "Try another filter or search term."
                  : "Convert your first file and we’ll keep track of it right here."}
              </p>
              <Link href="/converter" className="small-link">
                {jobs.length ? "Open converter" : "Convert your first file"}{" "}
                <ArrowRight size={14} />
              </Link>
            </div>
          )}
          <div className="panel-footnote">
            <CheckCircle2 size={12} /> Showing your 10 most recent conversions.
          </div>
        </section>
        <aside className="dashboard-right">
          <section className="templates-panel">
            <div className="panel-heading">
              <div>
                <h2>Skip the blank page</h2>
                <p>A good starting point goes a long way.</p>
              </div>
            </div>
            <div className="template-mini-list">
              {templates.map((t) => (
                <Link href={t.href} key={t.title} className="template-mini">
                  <div className={`template-sketch sketch-${t.type}`}>
                    <TemplateSketch type={t.type} />
                  </div>
                  <div>
                    <h3>{t.title}</h3>
                    <p>{t.description}</p>
                  </div>
                  <ArrowUpRight size={14} />
                </Link>
              ))}
            </div>
            <Link href="/templates" className="template-browse">
              Explore all templates <ArrowRight size={14} />
            </Link>
          </section>
          <Link href="/ai" className="ai-prompt-card">
            <span className="ai-prompt-icon">
              <Sparkles size={20} />
            </span>
            <div>
              <h3>A thought is all it takes.</h3>
              <p>Describe your idea. Let AI help you connect the dots.</p>
              <span>
                Try the AI assistant <ArrowUpRight size={13} />
              </span>
            </div>
          </Link>
        </aside>
      </div>
    </div>
  );
}
