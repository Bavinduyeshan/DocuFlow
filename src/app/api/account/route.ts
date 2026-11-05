import { rm } from "node:fs/promises";
import { z } from "zod";
import { pool } from "@/lib/db";
import { getUser, verifyPassword, endSession } from "@/lib/auth";
import { audit } from "@/lib/audit";
export async function GET() {
  const user = await getUser(); if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const { rows } = await pool.query("SELECT name,email,plan,email_verified_at IS NOT NULL AS verified, password_hash IS NOT NULL AS has_password FROM users WHERE id=$1", [user.id]);
  return Response.json(rows[0]);
}
export async function PATCH(req: Request) {
  const user = await getUser(); if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const p = z.object({ name: z.string().trim().min(1).max(80) }).safeParse(await req.json());
  if (!p.success) return Response.json({ error: "Enter a name of up to 80 characters." }, { status: 400 });
  await pool.query("UPDATE users SET name=$2 WHERE id=$1", [user.id, p.data.name]);
  return Response.json({ ok: true });
}
export async function DELETE(req: Request) {
  const user = await getUser(); if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const p = z.object({ password: z.string().max(200).optional(), confirmEmail: z.string().max(200).optional() }).safeParse(await req.json());
  const { rows } = await pool.query("SELECT password_hash FROM users WHERE id=$1", [user.id]);
  const ok = p.success && (rows[0].password_hash ? await verifyPassword(p.data.password ?? "", rows[0].password_hash) : p.data.confirmEmail?.toLowerCase() === user.email);
  if (!ok) return Response.json({ error: rows[0].password_hash ? "Your password is incorrect." : "Type your email address to confirm." }, { status: 403 });
  const shared = await pool.query("SELECT 1 FROM organizations o WHERE o.owner_id=$1 AND EXISTS (SELECT 1 FROM org_members m WHERE m.org_id=o.id AND m.user_id<>$1) LIMIT 1", [user.id]);
  if (shared.rowCount) return Response.json({ error: "You own a team that has other members. Remove them or delete the team first." }, { status: 409 });
  const files = (await pool.query("SELECT input_path, output_path FROM conversion_jobs WHERE owner_id=$1", [user.id])).rows;
  await audit("account.delete", null, null, { email: user.email });
  await pool.query("DELETE FROM users WHERE id=$1", [user.id]);
  await Promise.all(files.flatMap((f) => [f.input_path, f.output_path]).filter(Boolean).map((f) => rm(f, { force: true })));
  await endSession();
  return Response.json({ ok: true });
}
