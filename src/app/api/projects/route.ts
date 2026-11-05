import { z } from "zod";
import { pool } from "@/lib/db";
import { getUser } from "@/lib/auth";
export async function GET(req: Request) {
  const user = await getUser(); if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const sp = new URL(req.url).searchParams; const q = (sp.get("q") ?? "").trim().slice(0, 100).replace(/[%_\\]/g, "\\$&");
  const { rows } = await pool.query(`SELECT id,name,kind,updated_at,deleted_at FROM projects WHERE owner_id=$1 AND (deleted_at IS NOT NULL) = $2 AND name ILIKE $3 ORDER BY updated_at DESC LIMIT 200`, [user.id, sp.get("trash") === "1", `%${q}%`]);
  return Response.json(rows);
}
export async function POST(req: Request) {
  const user = await getUser(); if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const p = z.object({ name: z.string().trim().min(1).max(100), kind: z.enum(["document", "diagram", "architecture", "other"]) }).safeParse(await req.json());
  if (!p.success) return Response.json({ error: "Enter a project name of up to 100 characters." }, { status: 400 });
  const n = await pool.query("SELECT count(*)::int AS n FROM projects WHERE owner_id=$1", [user.id]);
  if (n.rows[0].n >= 200) return Response.json({ error: "You have reached the limit of 200 projects. Delete some first." }, { status: 409 });
  const { rows } = await pool.query("INSERT INTO projects(owner_id,name,kind) VALUES ($1,$2,$3) RETURNING id,name,kind,updated_at,deleted_at", [user.id, p.data.name, p.data.kind]);
  return Response.json(rows[0], { status: 201 });
}
