import { getUser } from "@/lib/auth";
import { z } from "zod";
import { pool } from "@/lib/db";
const Patch = z.object({ status: z.enum(["queued","processing","completed","failed","cancelled"]).optional(), progress: z.number().int().min(0).max(100).optional() });
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const p = Patch.safeParse(await req.json());
  if (!p.success) return Response.json({ error: p.error.flatten() }, { status: 400 });
  const { rows } = await pool.query("UPDATE conversion_jobs SET status=COALESCE($2,status), progress=COALESCE($3,progress) WHERE id=$1 AND owner_id=$4 RETURNING *", [id, p.data.status ?? null, p.data.progress ?? null, user.id]);
  return rows[0] ? Response.json(rows[0]) : Response.json({ error: "Job not found" }, { status: 404 });
}
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  await pool.query("DELETE FROM conversion_jobs WHERE id=$1 AND owner_id=$2", [id, user.id]);
  return new Response(null, { status: 204 });
}
