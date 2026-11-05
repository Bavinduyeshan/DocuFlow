import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import EmbeddedPostgres from "embedded-postgres";
// Uses TEST_DATABASE_URL when set (CI); otherwise starts a throwaway embedded Postgres. Never touches your dev database.
export default async function setup() {
  if (process.env.TEST_DATABASE_URL) return;
  const pg = new EmbeddedPostgres({ databaseDir: mkdtempSync(path.join(tmpdir(), "df-pg-")), user: "test", password: "test", port: 54329, persistent: false });
  await pg.initialise(); await pg.start(); await pg.createDatabase("docuflow_test");
  process.env.TEST_DATABASE_URL = "postgres://test:test@localhost:54329/docuflow_test";
  return async () => { await pg.stop(); };
}
