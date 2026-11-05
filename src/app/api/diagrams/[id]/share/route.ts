import { z } from "zod";
import { pool } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { roleOf, isUuid } from "@/lib/orgs";
import { audit } from "@/lib/audit";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(); const { id } = await params;
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const p = z.object({ orgId: z.string().uuid().nullable() }).safeParse(await req.json());
  if (!p.success || !isUuid(id)) return Response.json({ error: "Choose a team or null to stop sharing." }, { status: 400 });
  if (p.data.orgId && !(await roleOf(p.data.orgId, user.id))) return Response.json({ error: "You are not a member of that team." }, { status: 403 });
  const { rows } = await pool.query("UPDATE diagrams SET org_id=$3 WHERE id=$1 AND owner_id=$2 RETURNING id", [id, user.id, p.data.orgId]);
  if (!rows[0]) return Response.json({ error: "Only the owner can change sharing." }, { status: 404 });
  await audit("diagram.share", user.id, p.data.orgId, { diagramId: id });
  return Response.json({ ok: true });
}
