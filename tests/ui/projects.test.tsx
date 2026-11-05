// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import Projects from "@/app/projects/page";
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe("Projects page", () => {
  it("lists projects, offers rename and trash, and shows empty states", async () => {
    let list = [{ id: "p1", name: "Quarterly report", kind: "document", updated_at: new Date().toISOString() }]; const calls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => { calls.push(`${init?.method ?? "GET"} ${url}`); if (init?.method === "PATCH") { list = []; return Response.json({}); } return Response.json(list); }));
    render(<Projects />); expect(await screen.findByText("Quarterly report")).toBeTruthy();
    fireEvent.click(screen.getByText("Move to trash")); expect(await screen.findByText(/No projects yet/)).toBeTruthy(); expect(calls).toContain("PATCH /api/projects/p1");
  });
  it("shows an empty trash message", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json([]))); render(<Projects />); fireEvent.click(screen.getByText("Trash")); expect(await screen.findByText("The trash is empty.")).toBeTruthy();
  });
});
