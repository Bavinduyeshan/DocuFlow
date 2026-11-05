import { z } from "zod";
import { pool } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { diagramAccess } from "@/lib/diagram-access";
import { schemas } from "@/lib/diagram-schemas";
type Ctx = { params: Promise<{ id: string }> };
export async function GET(_: Request, { params }: Ctx) {
  const user = await getUser(); if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const a = await diagramAccess((await params).id, user.id);
  return a ? Response.json({ id: a.d.id, type: a.d.type, graph: a.d.graph, version: a.d.version, canEdit: a.canEdit }) : Response.json({ error: "Diagram not found." }, { status: 404 });
}
export async function PUT(req: Request, { params }: Ctx) {
  const user = await getUser(); if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const a = await diagramAccess((await params).id, user.id);
  if (!a) return Response.json({ error: "Diagram not found." }, { status: 404 });
  if (!a.canEdit) return Response.json({ error: "You have view-only access to this diagram." }, { status: 403 });
  const body = z.object({ baseVersion: z.number().int(), graph: z.unknown() }).safeParse(await req.json());
  const g = body.success ? schemas[a.d.type as keyof typeof schemas].safeParse(body.data.graph) : null;
  if (!body.success || !g?.success) return Response.json({ error: "Invalid diagram." }, { status: 400 });
  // Optimistic concurrency: reject edits made on top of an out-of-date copy instead of silently overwriting.
  const { rows } = await pool.query("UPDATE diagrams SET graph=$1, version=version+1, updated_at=now() WHERE id=$2 AND version=$3 RETURNING version", [g.data, a.d.id, body.data.baseVersion]);
  if (!rows[0]) return Response.json({ error: "Someone else changed this diagram. Reload to see their changes.", currentVersion: a.d.version }, { status: 409 });
  return Response.json({ version: rows[0].version });
}
