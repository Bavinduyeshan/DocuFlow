import { audit } from "@/lib/audit";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { pool } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { roleOf, canManage, isUuid, sha } from "@/lib/orgs";
import { sendMail, APP_URL } from "@/lib/mail";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(); const { id } = await params;
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const mine = isUuid(id) ? await roleOf(id, user.id) : null;
  if (!canManage(mine)) return Response.json({ error: "Only owners and admins can invite people." }, { status: 403 });
  const p = z.object({ email: z.string().trim().toLowerCase().email(), role: z.enum(["admin", "editor", "commenter", "viewer"]) }).safeParse(await req.json());
  if (!p.success) return Response.json({ error: "Enter a valid email and role." }, { status: 400 });
  if (p.data.role === "admin" && mine !== "owner") return Response.json({ error: "Only the owner can invite admins." }, { status: 403 });
  const raw = randomBytes(32).toString("hex");
  await pool.query("INSERT INTO org_invites(token_hash,org_id,email,role,expires_at) VALUES ($1,$2,$3,$4, now() + interval '7 days')", [sha(raw), id, p.data.email, p.data.role]);
  await audit("org.invite", user.id, id, { email: p.data.email, role: p.data.role });
  const { rows } = await pool.query("SELECT name FROM organizations WHERE id=$1", [id]);
  await sendMail(p.data.email, `${user.name} invited you to ${rows[0].name} on DocuFlow`, `Join the team as ${p.data.role} (valid for 7 days):\n${APP_URL}/join?token=${raw}`).catch((e) => console.error("mail failed", e));
  return Response.json({ ok: true }, { status: 201 });
}
