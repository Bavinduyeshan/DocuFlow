"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Search,
  Menu,
  ChevronRight,
  ArrowUpRight,
  X,
  Command,
  Layers2,
} from "lucide-react";
import { workspaceNav } from "@/lib/workspace-nav";
import Sidebar from "./Sidebar";

type User = { name: string; email: string };
export default function WorkspaceShell({
  user,
  children,
}: {
  user: User | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchButton = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const searchDialog = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const current = workspaceNav.find(
    (item) =>
      item.href === pathname ||
      (item.href !== "/" && pathname.startsWith(`${item.href}/`)),
  );
  const results = workspaceNav.filter((item) =>
    `${item.label} ${item.description}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);
  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key === "k") {
        event.preventDefault();
        setSearchOpen((value) => !value);
      }
      if (event.key === "Escape" && (searchOpen || mobileOpen)) {
        setSearchOpen(false);
        setMobileOpen(false);
        (searchOpen ? searchButton : menuButton).current?.focus();
      }
    }
    if (user) document.addEventListener("keydown", keyboard);
    return () => document.removeEventListener("keydown", keyboard);
  }, [user, searchOpen, mobileOpen]);
  useEffect(() => {
    if (!mobileOpen && !searchOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (searchOpen) searchInput.current?.focus();
    else document.querySelector<HTMLButtonElement>(".sidebar-close")?.focus();
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen, searchOpen]);
  if (!user)
    return (
      <main id="main" className="public-main">
        {children}
      </main>
    );
  return (
    <div className="workspace-shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Sidebar
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        name={user.name}
        email={user.email}
      />
      <div className="workspace-body">
        <header className="workspace-topbar">
          <div className="flex min-w-0 items-center gap-3">
            <button
              ref={menuButton}
              className="icon-button mobile-menu-button"
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              aria-controls="workspace-navigation"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={21} />
            </button>
            <span className="topbar-workspace">
              <Layers2 size={15} /> Workspace
            </span>
            <ChevronRight size={13} className="text-slate-300" />
            <span className="truncate text-xs font-medium text-slate-700">
              {current?.label ?? "Workspace"}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <button
              ref={searchButton}
              className="workspace-search-button"
              onClick={() => {
                setQuery("");
                setSearchOpen(true);
              }}
              aria-label="Search workspace"
            >
              <Search size={15} />
              <span>Find a tool or page…</span>
              <kbd>
                <Command size={10} /> K
              </kbd>
            </button>
            <Link
              href="/settings"
              className="topbar-avatar"
              aria-label="Account settings"
            >
              {user.name[0]?.toUpperCase() || "D"}
            </Link>
          </div>
        </header>
        <main id="main" className="workspace-content">
          {children}
        </main>
        <footer className="workspace-footer">
          <span>A little less busywork. A lot more flow.</span>
          <span>
            DocuFlow <span className="mx-2 text-slate-300">/</span> Your ideas,
            connected.
          </span>
        </footer>
      </div>
      {searchOpen && (
        <div
          className="command-backdrop"
          onClick={() => {
            setSearchOpen(false);
            searchButton.current?.focus();
          }}
        >
          <div
            ref={searchDialog}
            className="command-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Search workspace"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => {
              if (event.key !== "Tab") return;
              const focusable =
                searchDialog.current?.querySelectorAll<HTMLElement>(
                  "input, button, a[href]",
                );
              if (!focusable?.length) return;
              const first = focusable[0],
                last = focusable[focusable.length - 1];
              if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
              }
            }}
          >
            <div className="command-input">
              <Search size={20} />
              <input
                ref={searchInput}
                placeholder="Where would you like to go?"
                aria-label="Find a tool or page"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <button
                aria-label="Close search"
                className="icon-button"
                onClick={() => {
                  setSearchOpen(false);
                  searchButton.current?.focus();
                }}
              >
                <X size={18} />
              </button>
            </div>
            <div className="command-results">
              <p>YOUR WORKSPACE</p>
              {results.map(({ label, icon: Icon, href, description }) => (
                <Link
                  href={href}
                  key={href}
                  onClick={() => setSearchOpen(false)}
                >
                  <span className="command-result-icon">
                    <Icon size={19} />
                  </span>
                  <span>
                    <strong>{label}</strong>
                    <small>{description}</small>
                  </span>
                  <ArrowUpRight size={15} className="ml-auto text-slate-400" />
                </Link>
              ))}
              {!results.length && (
                <div className="p-6 text-center text-sm text-slate-500">
                  No tools match “{query}”. Try “PDF” or “diagrams”.
                </div>
              )}
            </div>
            <div className="command-hint">
              Click a result to open it <span>esc to close</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
