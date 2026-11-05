// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import Diagrams from "@/app/diagrams/page";
vi.mock("mermaid", () => ({ default: { initialize() {}, render: async () => ({ svg: "<svg></svg>" }) } }));
class FakeES { static last: FakeES; onmessage: ((e: { data: string }) => void) | null = null; constructor(public url: string) { FakeES.last = this; } close() {} }
type Doc = { id: string; type: string; graph: { source: string }; version: number; canEdit: boolean };
let doc: Doc; let calls: { url: string; method: string; body?: any }[]; let putStatus = 200;
beforeEach(() => {
  doc = { id: "d1", type: "mermaid", graph: { source: "flowchart TD\n A-->B" }, version: 3, canEdit: true }; calls = []; putStatus = 200;
  vi.stubGlobal("EventSource", FakeES);
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET"; calls.push({ url, method, body: init?.body ? JSON.parse(init.body as string) : undefined });
    if (url === "/api/orgs") return Response.json([{ id: "o1", name: "Clinic" }]);
    if (url.startsWith("/api/diagrams?type=mermaid") || (url === "/api/diagrams/d1" && method === "GET")) return Response.json(doc);
    if (url === "/api/diagrams/d1" && method === "PUT") return putStatus === 200 ? Response.json({ version: 4 }) : Response.json({ error: "Someone else changed this diagram. Reload to see their changes." }, { status: putStatus });
    if (url.endsWith("/share")) return Response.json({ ok: true });
    return Response.json({});
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const loaded = async () => { render(<Diagrams />); await waitFor(() => expect((screen.getByLabelText("Mermaid source") as HTMLTextAreaElement).value).toContain("A-->B")); await screen.findByLabelText("Share with team"); };
describe("Diagram Studio collaboration UI", () => {
  it("saves against the loaded version", async () => {
    await loaded(); fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Saved."); const put = calls.find((c) => c.method === "PUT")!;
    expect(put.url).toBe("/api/diagrams/d1"); expect(put.body).toMatchObject({ baseVersion: 3, graph: { source: "flowchart TD\n A-->B" } });
  });
  it("shows the conflict message when someone else saved first", async () => {
    putStatus = 409; await loaded(); fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText(/Someone else changed this diagram/)).toBeTruthy();
  });
  it("offers a reload when a live update arrives, and loads the new content", async () => {
    await loaded(); expect(screen.queryByRole("alert")).toBeNull();
    doc = { ...doc, version: 5, graph: { source: "flowchart TD\n X-->Y" } };
    FakeES.last.onmessage!({ data: JSON.stringify({ version: 5 }) });
    fireEvent.click(await screen.findByRole("button", { name: "Reload" }));
    await waitFor(() => expect((screen.getByLabelText("Mermaid source") as HTMLTextAreaElement).value).toContain("X-->Y"));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });
  it("shares with the chosen team, and stops sharing", async () => {
    await loaded(); fireEvent.change(screen.getByLabelText("Share with team"), { target: { value: "o1" } });
    await screen.findByText("Shared with your team."); expect(calls.find((c) => c.url.endsWith("/share"))!.body).toEqual({ orgId: "o1" });
    fireEvent.change(screen.getByLabelText("Share with team"), { target: { value: "" } });
    await screen.findByText("Sharing stopped.");
  });
  it("is read-only for viewers", async () => {
    doc.canEdit = false; await loaded();
    expect((screen.getByRole("button", { name: "Save" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByLabelText("Mermaid source") as HTMLTextAreaElement).readOnly).toBe(true);
    expect(screen.getByText(/view-only access/)).toBeTruthy();
  });
});
