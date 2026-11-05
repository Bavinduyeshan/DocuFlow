import { audit } from "@/lib/audit";
import { pool } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { roleOf, canManage, isUuid } from "@/lib/orgs";
type Ctx = { params: Promise<{ id: string }> };
export async function GET(_: Request, { params }: Ctx) {
  const user = await getUser(); const { id } = await params;
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  if (!isUuid(id) || !(await roleOf(id, user.id))) return Response.json({ error: "You are not a member of this team." }, { status: 403 });
  const { rows } = await pool.query("SELECT u.id, u.name, u.email, m.role FROM org_members m JOIN users u ON u.id=m.user_id WHERE m.org_id=$1 ORDER BY u.name", [id]);
  return Response.json(rows);
}
export async function DELETE(req: Request, { params }: Ctx) {
  const user = await getUser(); const { id } = await params;
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const target = new URL(req.url).searchParams.get("userId");
  const mine = isUuid(id) ? await roleOf(id, user.id) : null;
  if (!mine || !isUuid(target)) return Response.json({ error: "You are not a member of this team." }, { status: 403 });
  const self = target === user.id;
  if (!self && !canManage(mine)) return Response.json({ error: "Only owners and admins can remove members." }, { status: 403 });
  const theirs = await roleOf(id, target);
  if (!theirs) return Response.json({ error: "Member not found." }, { status: 404 });
  if (theirs === "owner") return Response.json({ error: "The owner can not be removed." }, { status: 403 });
  if (!self && mine === "admin" && theirs === "admin") return Response.json({ error: "Only the owner can remove admins." }, { status: 403 });
  await pool.query("DELETE FROM org_members WHERE org_id=$1 AND user_id=$2", [id, target]);
  await audit("org.member_removed", user.id, id, { userId: target });
  return new Response(null, { status: 204 });
}
