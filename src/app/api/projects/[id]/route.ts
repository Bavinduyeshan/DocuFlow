import { z } from "zod";
import { pool } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { isUuid } from "@/lib/orgs";
type Ctx = { params: Promise<{ id: string }> };
export async function PATCH(req: Request, { params }: Ctx) {
  const user = await getUser(); const { id } = await params; if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const p = z.object({ name: z.string().trim().min(1).max(100).optional(), trashed: z.boolean().optional() }).safeParse(await req.json());
  if (!p.success || !isUuid(id)) return Response.json({ error: "Invalid request." }, { status: 400 });
  const { rows } = await pool.query("UPDATE projects SET name=COALESCE($3,name), deleted_at=CASE WHEN $4::boolean IS NULL THEN deleted_at WHEN $4 THEN now() ELSE NULL END, updated_at=now() WHERE id=$1 AND owner_id=$2 RETURNING id,name,kind,updated_at,deleted_at", [id, user.id, p.data.name ?? null, p.data.trashed ?? null]);
  return rows[0] ? Response.json(rows[0]) : Response.json({ error: "Project not found." }, { status: 404 });
}
export async function DELETE(_: Request, { params }: Ctx) {
  const user = await getUser(); const { id } = await params; if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  if (!isUuid(id)) return Response.json({ error: "Project not found." }, { status: 404 });
  const { rowCount } = await pool.query("DELETE FROM projects WHERE id=$1 AND owner_id=$2 AND deleted_at IS NOT NULL", [id, user.id]);
  return rowCount ? new Response(null, { status: 204 }) : Response.json({ error: "Move the project to the trash before deleting it forever." }, { status: 409 });
}
