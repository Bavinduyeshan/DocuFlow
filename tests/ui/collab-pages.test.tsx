// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import Erd from "@/app/erd/page";
import Engineering from "@/app/engineering/page";
import Team from "@/app/team/page";
vi.mock("mermaid", () => ({ default: { initialize() {}, render: async () => ({ svg: "<svg></svg>" }) } }));
class FakeES { onmessage = null; close() {} }
let calls: { url: string; method: string; body?: any }[];
const serve = (doc: object) => vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
  const method = init?.method ?? "GET"; calls.push({ url, method, body: init?.body ? JSON.parse(init.body as string) : undefined });
  if (url === "/api/orgs") return Response.json([]);
  if (method === "PUT") return Response.json({ version: 3 });
  return Response.json(doc);
}));
beforeEach(() => { calls = []; vi.stubGlobal("EventSource", FakeES); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); window.history.pushState({}, "", "/"); });
const erd = { tables: [{ name: "patients", cols: [{ name: "id", type: "uuid", pk: true, nullable: false, unique: false, ref: "" }] }] };
describe("shared ERD and architecture diagrams", () => {
  it("opens a teammate's ERD read-only", async () => {
    window.history.pushState({}, "", "/erd?open=d1"); serve({ id: "d1", type: "erd", graph: erd, version: 2, canEdit: false });
    render(<Erd />); await screen.findByDisplayValue("patients");
    expect((screen.getByRole("button", { name: "Save" }) as HTMLButtonElement).disabled).toBe(true); expect(screen.getByText(/view-only access/)).toBeTruthy();
    expect(calls[0].url).toBe("/api/diagrams/d1");
  });
  it("saves the ERD against the loaded version", async () => {
    serve({ id: "d1", type: "erd", graph: erd, version: 2 }); render(<Erd />); await screen.findByDisplayValue("patients");
    fireEvent.click(screen.getByRole("button", { name: "Save" })); await screen.findByText("Saved as version 3.");
    const put = calls.find((c) => c.method === "PUT")!; expect(put.url).toBe("/api/diagrams/d1"); expect(put.body.baseVersion).toBe(2); expect(put.body.graph.tables[0].name).toBe("patients");
  });
  it("saves the architecture with the loaded version", async () => {
    const graph = { nodes: [{ id: "n", name: "Billing", kind: "service", port: 9000, x: 5, y: 5 }], edges: [] };
    serve({ id: "a1", type: "architecture", graph, version: 4 }); render(<Engineering />); await screen.findByText("Billing");
    fireEvent.click(screen.getByRole("button", { name: "Save diagram" })); await screen.findByText("Saved as version 3.");
    expect(calls.find((c) => c.method === "PUT")!.body).toMatchObject({ baseVersion: 4, graph: { nodes: [{ name: "Billing" }] } });
  });
  it("links shared diagrams to the editor for their type", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => Response.json(url === "/api/orgs" ? [{ id: "o1", name: "Clinic", role: "viewer" }] : url.endsWith("/diagrams") ? [{ id: "e1", type: "erd", owner: "Ann" }, { id: "a1", type: "architecture", owner: "Ann" }] : [])));
    render(<Team />); await waitFor(() => expect(screen.getByText(/erd diagram/).closest("a")!.getAttribute("href")).toBe("/erd?open=e1"));
    expect(screen.getByText(/architecture diagram/).closest("a")!.getAttribute("href")).toBe("/engineering?open=a1");
  });
});
