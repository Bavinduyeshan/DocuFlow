import { z } from "zod";
import { pool } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { EMPTY_DOC } from "@/lib/doc-schema";
export async function GET() {
  const user = await getUser(); if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const { rows } = await pool.query("SELECT id,title,version,updated_at FROM documents WHERE owner_id=$1 ORDER BY updated_at DESC LIMIT 500", [user.id]);
  return Response.json(rows);
}
export async function POST(req: Request) {
  const user = await getUser(); if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const p = z.object({ title: z.string().trim().min(1).max(200).optional() }).safeParse(await req.json().catch(() => ({})));
  if (!p.success) return Response.json({ error: "Enter a title of up to 200 characters." }, { status: 400 });
  if ((await pool.query("SELECT count(*)::int AS n FROM documents WHERE owner_id=$1", [user.id])).rows[0].n >= 500) return Response.json({ error: "You have reached the limit of 500 documents." }, { status: 409 });
  const { rows } = await pool.query("INSERT INTO documents(owner_id,title,content) VALUES ($1,$2,$3) RETURNING id,title,version", [user.id, p.data.title ?? "Untitled document", EMPTY_DOC]);
  return Response.json(rows[0], { status: 201 });
}
