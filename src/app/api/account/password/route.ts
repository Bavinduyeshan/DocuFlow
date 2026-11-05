import { z } from "zod";
import { pool } from "@/lib/db";
import { getUser, verifyPassword, hashPassword, startSession } from "@/lib/auth";
import { audit } from "@/lib/audit";
export async function POST(req: Request) {
  const user = await getUser(); if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const p = z.object({ current: z.string().max(200).optional(), next: z.string().min(10, "Use at least 10 characters.").max(200) }).safeParse(await req.json());
  if (!p.success) return Response.json({ error: p.error.issues[0].message }, { status: 400 });
  const { rows } = await pool.query("SELECT password_hash FROM users WHERE id=$1", [user.id]);
  if (rows[0].password_hash && !(await verifyPassword(p.data.current ?? "", rows[0].password_hash))) return Response.json({ error: "Your current password is incorrect." }, { status: 403 });
  await pool.query("UPDATE users SET password_hash=$2 WHERE id=$1", [user.id, await hashPassword(p.data.next)]);
  await pool.query("DELETE FROM sessions WHERE user_id=$1", [user.id]); // sign out everywhere else, then keep this device signed in
  await startSession(user.id); await audit("password_change", user.id);
  return Response.json({ ok: true });
}
