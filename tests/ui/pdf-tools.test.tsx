// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import PdfTools from "@/app/pdf-tools/page";
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const pick = () => fireEvent.change(screen.getByLabelText("PDF files"), { target: { files: [new File(["%PDF"], "a.pdf")] } });
describe("PDF tools page", () => {
  it("shows only the fields an operation needs", () => {
    render(<PdfTools />); expect(screen.queryByLabelText("pages")).toBeNull();
    fireEvent.change(screen.getByLabelText("Operation"), { target: { value: "rotate" } }); expect(screen.getByLabelText("pages")).toBeTruthy(); expect(screen.getByLabelText("Degrees")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Operation"), { target: { value: "watermark" } }); expect(screen.getByLabelText("text")).toBeTruthy(); expect(screen.queryByLabelText("pages")).toBeNull();
  });
  it("sends the operation and options, then offers the download", async () => {
    const f = vi.fn(async () => new Response("%PDF")); vi.stubGlobal("fetch", f); URL.createObjectURL = vi.fn(() => "blob:result");
    render(<PdfTools />); fireEvent.change(screen.getByLabelText("Operation"), { target: { value: "extract" } }); pick(); fireEvent.change(screen.getByLabelText("pages"), { target: { value: "1-2" } });
    fireEvent.click(screen.getByRole("button", { name: "Run" })); expect((await screen.findByText("Download extract.pdf")).getAttribute("href")).toBe("blob:result");
    const body = (f.mock.calls[0] as unknown as [string, RequestInit])[1].body as FormData; expect([body.get("operation"), body.get("pages")]).toEqual(["extract", "1-2"]);
  });
  it("shows the server's error message", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "Pages must be between 1 and 3." }, { status: 400 })));
    render(<PdfTools />); pick(); fireEvent.click(screen.getByRole("button", { name: "Run" })); expect(await screen.findByRole("alert")).toBeTruthy(); expect(screen.getByText(/between 1 and 3/)).toBeTruthy();
  });
});
