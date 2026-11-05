import { z } from "zod";
import { pool } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { isUuid } from "@/lib/orgs";
import { snapshot } from "@/lib/doc-versions";
type Ctx = { params: Promise<{ id: string }> };
const owned = async (id: string, userId: string) => isUuid(id) && (await pool.query("SELECT 1 FROM documents WHERE id=$1 AND owner_id=$2", [id, userId])).rowCount === 1;
export async function GET(_: Request, { params }: Ctx) {
  const user = await getUser(); const { id } = await params; if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  if (!(await owned(id, user.id))) return Response.json({ error: "Document not found." }, { status: 404 });
  return Response.json((await pool.query("SELECT id,version,title,created_at FROM document_versions WHERE document_id=$1 ORDER BY created_at DESC", [id])).rows);
}
export async function POST(req: Request, { params }: Ctx) { // restore
  const user = await getUser(); const { id } = await params; if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const p = z.object({ versionId: z.string().uuid() }).safeParse(await req.json());
  if (!p.success || !(await owned(id, user.id))) return Response.json({ error: "Document or version not found." }, { status: 404 });
  const v = (await pool.query("SELECT title,content FROM document_versions WHERE id=$1 AND document_id=$2", [p.data.versionId, id])).rows[0];
  if (!v) return Response.json({ error: "Document or version not found." }, { status: 404 });
  await snapshot(id); // restoring is itself undoable
  const { rows } = await pool.query("UPDATE documents SET title=$2, content=$3, version=version+1, updated_at=now() WHERE id=$1 RETURNING version", [id, v.title, v.content]);
  return Response.json({ version: rows[0].version });
}
