import { schemas } from "@/lib/diagram-schemas";
import { z } from "zod";
import { pool } from "@/lib/db";
import { getUser } from "@/lib/auth";
type T = keyof typeof schemas;
const typeOf = (req: Request): T | null => { const t = new URL(req.url).searchParams.get("type") ?? "architecture"; return t in schemas ? (t as T) : null; };
export async function GET(req: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const type = typeOf(req);
  if (!type) return Response.json({ error: "Unknown diagram type." }, { status: 400 });
  const { rows } = await pool.query("SELECT id, graph, version FROM diagrams WHERE type=$1 AND owner_id=$2 ORDER BY updated_at DESC LIMIT 1", [type, user.id]);
  return Response.json(rows[0] ?? null);
}
export async function PUT(req: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const type = typeOf(req);
  if (!type) return Response.json({ error: "Unknown diagram type." }, { status: 400 });
  const p = schemas[type].safeParse(await req.json());
  if (!p.success) return Response.json({ error: p.error.flatten() }, { status: 400 });
  const isNew = new URL(req.url).searchParams.get("new") === "1";
  const cur = isNew ? { rows: [] as { id: string }[] } : await pool.query("SELECT id FROM diagrams WHERE type=$1 AND owner_id=$2 ORDER BY updated_at DESC LIMIT 1", [type, user.id]);
  const { rows } = cur.rows[0]
    ? await pool.query("UPDATE diagrams SET graph=$1, version=version+1, updated_at=now() WHERE id=$2 RETURNING id, version", [p.data, cur.rows[0].id])
    : await pool.query("INSERT INTO diagrams(type, graph, owner_id) VALUES ($1,$2,$3) RETURNING id, version", [type, p.data, user.id]);
  return Response.json(rows[0]);
}
