import { createHash } from "node:crypto";
import { z } from "zod";
import { pool } from "./db";
export const sha = (t: string) => createHash("sha256").update(t).digest("hex");
export const isUuid = (s: string | null): s is string => z.string().uuid().safeParse(s).success;
export async function roleOf(orgId: string, userId: string): Promise<string | null> {
  const { rows } = await pool.query("SELECT role FROM org_members WHERE org_id=$1 AND user_id=$2", [orgId, userId]);
  return rows[0]?.role ?? null;
}
export const canManage = (r: string | null) => r === "owner" || r === "admin";
