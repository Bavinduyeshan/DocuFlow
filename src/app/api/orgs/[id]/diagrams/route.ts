import { pool } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { roleOf, isUuid } from "@/lib/orgs";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(); const { id } = await params;
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  if (!isUuid(id) || !(await roleOf(id, user.id))) return Response.json({ error: "You are not a member of this team." }, { status: 403 });
  const { rows } = await pool.query("SELECT d.id, d.type, d.version, u.name AS owner FROM diagrams d JOIN users u ON u.id=d.owner_id WHERE d.org_id=$1 ORDER BY d.updated_at DESC", [id]);
  return Response.json(rows);
}
