import { z } from "zod";
import { pool } from "@/lib/db";
import { consumeToken } from "@/lib/tokens";
import { hashPassword } from "@/lib/auth";
export async function POST(req: Request) {
  const p = z.object({ token: z.string().length(64), password: z.string().min(10, "Use at least 10 characters.").max(200) }).safeParse(await req.json());
  if (!p.success) return Response.json({ error: p.error.issues[0].message }, { status: 400 });
  const uid = await consumeToken(p.data.token, "reset");
  if (!uid) return Response.json({ error: "This reset link is invalid or has expired. Request a new one." }, { status: 400 });
  await pool.query("UPDATE users SET password_hash=$2 WHERE id=$1", [uid, await hashPassword(p.data.password)]);
  await pool.query("DELETE FROM sessions WHERE user_id=$1", [uid]);
  return Response.json({ ok: true });
}
