import { vi, beforeAll, beforeEach } from "vitest";
import { readFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import pg from "pg";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL!;
process.env.STORAGE_DIR = mkdtempSync(path.join(tmpdir(), "df-store-"));
vi.mock("next/headers", async () => { const { jar } = await import("./cookies"); return { cookies: async () => jar }; });
vi.mock("@/lib/mail", () => ({ APP_URL: "http://localhost:3000", sendMail: vi.fn(async () => {}) }));
const FILES = ["schema", "002_storage", "003_auth", "004_rate_limit", "005_email_ai", "006_teams_billing", "007_collab_sso_pay", "008_projects_account", "009_documents"].map((f) => path.resolve("db", f + ".sql"));
async function withDb<T>(fn: (c: pg.Client) => Promise<T>) { const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect(); try { return await fn(c); } finally { await c.end(); } }
beforeAll(() => withDb(async (c) => { for (const f of FILES) await c.query(readFileSync(f, "utf8")); }));
beforeEach(async () => {
  await withDb((c) => c.query("TRUNCATE users, projects, conversion_jobs, diagrams, sessions, email_tokens, ai_usage, login_attempts RESTART IDENTITY CASCADE"));
  (await import("./cookies")).jar.clear();
  vi.mocked((await import("@/lib/mail")).sendMail).mockClear();
});
