// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import WorkspaceShell from "@/components/WorkspaceShell";
import NewDocumentButton from "@/components/NewDocumentButton";
import DashboardView from "@/components/DashboardView";
const navigation = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => navigation,
}));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  navigation.push.mockReset();
});
const user = { name: "Alex Morgan", email: "alex@example.test" };
describe("Workspace navigation", () => {
  it("opens search from the keyboard, filters destinations, and returns focus on Escape", () => {
    render(
      <WorkspaceShell user={user}>
        <h1>Overview</h1>
      </WorkspaceShell>,
    );
    const trigger = screen.getByRole("button", { name: "Search workspace" });
    trigger.focus();
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    const dialog = screen.getByRole("dialog", { name: "Search workspace" });
    const search = within(dialog).getByRole("textbox", {
      name: "Find a tool or page",
    });
    expect(document.activeElement).toBe(search);
    fireEvent.change(search, { target: { value: "pdf" } });
    expect(within(dialog).getAllByRole("link")).toHaveLength(1);
    expect(within(dialog).getByRole("link").getAttribute("href")).toBe(
      "/pdf-tools",
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
  it("closes mobile navigation when a destination is selected", () => {
    render(
      <WorkspaceShell user={user}>
        <h1>Overview</h1>
      </WorkspaceShell>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    expect(
      screen
        .getByRole("button", { name: "Open navigation" })
        .getAttribute("aria-expanded"),
    ).toBe("true");
    const destination = screen.getByRole("link", { name: "Documents" });
    destination.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(destination);
    expect(
      screen
        .getByRole("button", { name: "Open navigation" })
        .getAttribute("aria-expanded"),
    ).toBe("false");
  });
});
describe("Document creation", () => {
  it("creates a real document and opens its editor", async () => {
    const fetchMock = vi.fn(async (_url: string, _options?: RequestInit) =>
      Response.json({ id: "new-doc" }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<NewDocumentButton />);
    fireEvent.click(screen.getByRole("button", { name: "New document" }));
    await waitFor(() =>
      expect(navigation.push).toHaveBeenCalledWith("/documents/new-doc"),
    );
    expect(fetchMock.mock.calls[0][0]).toBe("/api/documents");
  });
  it("shows a failed creation and allows another attempt", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ error: "Please try again." }, { status: 503 }),
      ),
    );
    render(<NewDocumentButton />);
    fireEvent.click(screen.getByRole("button", { name: "New document" }));
    expect(await screen.findByRole("alert")).toHaveProperty(
      "textContent",
      "Please try again.",
    );
    expect(
      (
        screen.getByRole("button", {
          name: "New document",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false);
    expect(navigation.push).not.toHaveBeenCalled();
  });
});
describe("Conversion overview", () => {
  it("combines status filters with search and links completed files to their download", () => {
    render(
      <DashboardView
        jobs={[
          {
            id: "1",
            file_name: "Report.docx",
            target_fmt: "pdf",
            status: "completed",
            progress: 100,
          },
          {
            id: "2",
            file_name: "Notes.docx",
            target_fmt: "txt",
            status: "processing",
            progress: 50,
          },
        ]}
      />,
    );
    expect(
      screen
        .getByRole("link", { name: "Download Report.docx" })
        .getAttribute("href"),
    ).toBe("/api/conversions/1/download");
    fireEvent.click(screen.getByRole("button", { name: "In progress" }));
    expect(screen.queryByText("Report.docx")).toBeNull();
    expect(screen.getByText("Notes.docx")).toBeTruthy();
    fireEvent.change(
      screen.getByRole("textbox", { name: "Search conversions" }),
      { target: { value: "Report" } },
    );
    expect(screen.getByText("No files match this view.")).toBeTruthy();
  });
});
