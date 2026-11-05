import { randomBytes, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { pool } from "./db";
const sha = (t: string) => createHash("sha256").update(t).digest("hex");
export { hashPassword, verifyPassword } from "./password";
export async function startSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  await pool.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES ($1,$2,now()+interval '30 days')", [sha(token), userId]);
  (await cookies()).set("session", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
}
export async function getUser(): Promise<{ id: string; email: string; name: string } | null> {
  const t = (await cookies()).get("session")?.value;
  if (!t) return null;
  const { rows } = await pool.query("SELECT u.id,u.email,u.name FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now()", [sha(t)]);
  return rows[0] ?? null;
}
export async function endSession() {
  const c = await cookies(); const t = c.get("session")?.value;
  if (t) await pool.query("DELETE FROM sessions WHERE token_hash=$1", [sha(t)]);
  c.delete("session");
}
