"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChevronRight, LogOut, X, Sparkles } from "lucide-react";
import { workspaceNav } from "@/lib/workspace-nav";
import Brand from "./Brand";
import NewDocumentButton from "./NewDocumentButton";

export default function Sidebar({
  open = false,
  onClose,
  name = "Your workspace",
  email = "",
}: {
  open?: boolean;
  onClose?: () => void;
  name?: string;
  email?: string;
}) {
  const pathname = usePathname();
  const initials =
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((x) => x[0])
      .join("")
      .toUpperCase() || "DF";
  return (
    <>
      <aside
        className={`workspace-sidebar ${open ? "is-open" : ""}`}
        id="workspace-navigation"
        aria-label="Workspace navigation"
        onKeyDown={(event) => {
          if (!open || event.key !== "Tab") return;
          const items = event.currentTarget.querySelectorAll<HTMLElement>(
            "a[href], button:not(:disabled), input:not(:disabled)",
          );
          if (!items.length) return;
          const first = items[0],
            last = items[items.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }}
      >
        <div className="sidebar-brand">
          <Brand />
          <button
            type="button"
            className="icon-button sidebar-close"
            aria-label="Close navigation"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        <Link href="/team" className="workspace-switcher" onClick={onClose}>
          <span className="workspace-avatar">{initials}</span>
          <span className="min-w-0 flex-1">
            <strong className="block truncate">My workspace</strong>
            <small>Personal workspace</small>
          </span>
          <ChevronRight size={14} />
        </Link>
        <div className="sidebar-create">
          <NewDocumentButton className="button-primary w-full" />
        </div>
        <nav className="sidebar-links">
          {["Workspace", "Create & transform", "Manage"].map((group) => (
            <div key={group} className="nav-group">
              <p>{group}</p>
              {workspaceNav
                .filter((item) => item.group === group)
                .map(({ label, icon: Icon, href }) => {
                  const active =
                    href === "/"
                      ? pathname === "/"
                      : pathname === href || pathname.startsWith(`${href}/`);
                  return (
                    <Link
                      href={href}
                      key={href}
                      onClick={onClose}
                      className={`sidebar-link ${active ? "active" : ""}`}
                      aria-current={active ? "page" : undefined}
                    >
                      <Icon size={17} strokeWidth={1.7} />
                      <span>{label}</span>
                      {active && <span className="active-indicator" />}
                    </Link>
                  );
                })}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Link href="/ai" className="sidebar-ai" onClick={onClose}>
            <Sparkles size={16} />
            <span>A little help from AI</span>
            <ArrowUpRight size={14} />
          </Link>
          <div className="sidebar-profile">
            <span className="profile-avatar">{initials}</span>
            <span className="min-w-0 flex-1">
              <strong className="block truncate">{name}</strong>
              <small className="block truncate">
                {email || "Your personal space"}
              </small>
            </span>
            <form action="/api/auth/logout" method="post">
              <button className="icon-button" aria-label="Sign out">
                <LogOut size={16} />
              </button>
            </form>
          </div>
        </div>
      </aside>
      {open && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation backdrop"
          onClick={onClose}
        />
      )}
    </>
  );
}
