import { z } from "zod";
import { pool } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { isUuid } from "@/lib/orgs";
import { validateDoc } from "@/lib/doc-schema";
import { snapshot } from "@/lib/doc-versions";
type Ctx = { params: Promise<{ id: string }> };
const SNAPSHOT_EVERY_MS = 5 * 60 * 1000;
export async function GET(_: Request, { params }: Ctx) {
  const user = await getUser(); const { id } = await params; if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const { rows } = isUuid(id) ? await pool.query("SELECT id,title,content,version FROM documents WHERE id=$1 AND owner_id=$2", [id, user.id]) : { rows: [] };
  return rows[0] ? Response.json(rows[0]) : Response.json({ error: "Document not found." }, { status: 404 });
}
export async function PUT(req: Request, { params }: Ctx) {
  const user = await getUser(); const { id } = await params; if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const raw = await req.text(); if (raw.length > 1_000_000) return Response.json({ error: "This document is too large to save (1 MB limit)." }, { status: 413 });
  let json: unknown; try { json = JSON.parse(raw); } catch { return Response.json({ error: "Invalid request." }, { status: 400 }); }
  const p = z.object({ title: z.string().trim().min(1).max(200), content: z.unknown(), baseVersion: z.number().int() }).safeParse(json);
  const bad = p.success ? validateDoc(p.data.content) : "Invalid request.";
  if (!p.success || bad) return Response.json({ error: bad ?? "Invalid request." }, { status: 400 });
  const { rows } = isUuid(id) ? await pool.query("SELECT version, (SELECT max(created_at) FROM document_versions WHERE document_id=documents.id) AS last_snap FROM documents WHERE id=$1 AND owner_id=$2", [id, user.id]) : { rows: [] };
  const cur = rows[0]; if (!cur) return Response.json({ error: "Document not found." }, { status: 404 });
  if (cur.version !== p.data.baseVersion) return Response.json({ error: "This document was changed somewhere else. Reload to see the latest version.", currentVersion: cur.version }, { status: 409 });
  if (!cur.last_snap || Date.now() - new Date(cur.last_snap).getTime() > SNAPSHOT_EVERY_MS) await snapshot(id); // keep a restore point before overwriting
  const u = await pool.query("UPDATE documents SET title=$3, content=$4, version=version+1, updated_at=now() WHERE id=$1 AND owner_id=$2 AND version=$5 RETURNING version", [id, user.id, p.data.title, p.data.content, p.data.baseVersion]);
  return u.rows[0] ? Response.json({ version: u.rows[0].version }) : Response.json({ error: "This document was changed somewhere else. Reload to see the latest version." }, { status: 409 });
}
export async function DELETE(_: Request, { params }: Ctx) {
  const user = await getUser(); const { id } = await params; if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const r = isUuid(id) ? await pool.query("DELETE FROM documents WHERE id=$1 AND owner_id=$2", [id, user.id]) : { rowCount: 0 };
  return r.rowCount ? new Response(null, { status: 204 }) : Response.json({ error: "Document not found." }, { status: 404 });
}
