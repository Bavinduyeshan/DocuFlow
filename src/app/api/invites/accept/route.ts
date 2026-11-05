import { z } from "zod";
import { pool } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { sha } from "@/lib/orgs";
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const p = z.object({ token: z.string().length(64) }).safeParse(await req.json());
  if (!p.success) return Response.json({ error: "Invalid invite." }, { status: 400 });
  const { rows } = await pool.query("SELECT org_id, email, role FROM org_invites WHERE token_hash=$1 AND expires_at>now()", [sha(p.data.token)]);
  const inv = rows[0];
  if (!inv) return Response.json({ error: "This invite is invalid or has expired." }, { status: 400 });
  if (inv.email !== user.email.toLowerCase()) return Response.json({ error: `This invite was sent to a different email address. Sign in as ${inv.email}.` }, { status: 403 });
  await pool.query("INSERT INTO org_members(org_id,user_id,role) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING", [inv.org_id, user.id, inv.role]);
  await pool.query("DELETE FROM org_invites WHERE token_hash=$1", [sha(p.data.token)]);
  return Response.json({ ok: true });
}
