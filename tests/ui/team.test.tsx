// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, waitFor, cleanup } from "@testing-library/react";
import Team from "@/app/team/page";
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const setup = (role: string) => vi.stubGlobal("fetch", vi.fn(async (url: string) => {
  if (url === "/api/orgs") return Response.json([{ id: "o1", name: "Clinic", role }]);
  if (url.endsWith("/members")) return Response.json([{ id: "u1", name: "Ann", email: "ann@x.dev", role: "owner" }]);
  if (url.endsWith("/diagrams")) return Response.json([{ id: "d1", type: "mermaid", owner: "Ann" }]);
  if (url.endsWith("/audit")) return role === "viewer" ? Response.json({ error: "no" }, { status: 403 }) : Response.json([{ at: new Date().toISOString(), action: "org.invite", actor: "ann@x.dev" }]);
  return Response.json({});
}));
describe("Team page", () => {
  it("shows shared diagrams with links and the activity log to admins", async () => {
    setup("admin"); render(<Team />);
    expect((await screen.findByText(/mermaid diagram/)).closest("a")!.getAttribute("href")).toBe("/diagrams?open=d1");
    expect(await screen.findByText(/org\.invite/)).toBeTruthy(); expect(screen.getByPlaceholderText("teammate@company.com")).toBeTruthy();
  });
  it("hides the activity log and invite form from viewers", async () => {
    setup("viewer"); render(<Team />); await screen.findByText(/mermaid diagram/);
    await waitFor(() => expect(screen.queryByText("Activity")).toBeNull()); expect(screen.queryByPlaceholderText("teammate@company.com")).toBeNull();
  });
});
