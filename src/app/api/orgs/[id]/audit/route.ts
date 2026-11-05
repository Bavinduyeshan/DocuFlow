import { pool } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { roleOf, canManage, isUuid } from "@/lib/orgs";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(); const { id } = await params;
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  if (!isUuid(id) || !canManage(await roleOf(id, user.id))) return Response.json({ error: "Only owners and admins can view the audit log." }, { status: 403 });
  const { rows } = await pool.query("SELECT a.at, a.action, a.meta, u.email AS actor FROM audit_events a LEFT JOIN users u ON u.id=a.user_id WHERE a.org_id=$1 ORDER BY a.at DESC LIMIT 100", [id]);
  return Response.json(rows);
}
