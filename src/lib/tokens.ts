import { randomBytes, createHash } from "node:crypto";
import { pool } from "./db";
const sha = (t: string) => createHash("sha256").update(t).digest("hex");
export async function createToken(userId: string, kind: "verify" | "reset", minutes: number) {
  const raw = randomBytes(32).toString("hex");
  await pool.query("INSERT INTO email_tokens(token_hash,user_id,kind,expires_at) VALUES ($1,$2,$3,now() + make_interval(mins => $4))", [sha(raw), userId, kind, minutes]);
  return raw;
}
export async function consumeToken(raw: string, kind: "verify" | "reset"): Promise<string | null> {
  const { rows } = await pool.query("DELETE FROM email_tokens WHERE token_hash=$1 AND kind=$2 AND expires_at>now() RETURNING user_id", [sha(raw), kind]);
  return rows[0]?.user_id ?? null;
}
