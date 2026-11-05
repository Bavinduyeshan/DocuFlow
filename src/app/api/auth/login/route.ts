import { audit } from "@/lib/audit";
import { z } from "zod";
import { pool } from "@/lib/db";
import { verifyPassword, startSession } from "@/lib/auth";
const Body = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(200) });
const LIMIT = 5, WINDOW = "15 minutes";
export async function POST(req: Request) {
  const p = Body.safeParse(await req.json());
  const bad = () => Response.json({ error: "Email or password is incorrect." }, { status: 401 });
  if (!p.success) return bad();
  // Only trust x-forwarded-for when running behind your own reverse proxy.
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const { rows: recent } = await pool.query(`SELECT count(*)::int AS n FROM login_attempts WHERE (email=$1 OR ip=$2) AND at > now() - interval '${WINDOW}'`, [p.data.email, ip]);
  if (recent[0].n >= LIMIT) return Response.json({ error: "Too many failed attempts. Try again in 15 minutes." }, { status: 429, headers: { "Retry-After": "900" } });
  const { rows } = await pool.query("SELECT id,password_hash FROM users WHERE email=$1", [p.data.email]);
  if (!(await verifyPassword(p.data.password, rows[0]?.password_hash ?? null))) {
    await pool.query("INSERT INTO login_attempts(email,ip) VALUES ($1,$2)", [p.data.email, ip]);
    await audit("login_failed", rows[0]?.id ?? null);
    return bad();
  }
  await pool.query("DELETE FROM login_attempts WHERE email=$1", [p.data.email]);
  await startSession(rows[0].id);
  await audit("login", rows[0].id);
  return Response.json({ ok: true });
}
