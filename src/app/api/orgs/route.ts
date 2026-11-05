import { audit } from "@/lib/audit";
import { z } from "zod";
import { pool } from "@/lib/db";
import { getUser } from "@/lib/auth";
export async function GET() {
  const user = await getUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const { rows } = await pool.query("SELECT o.id, o.name, m.role FROM organizations o JOIN org_members m ON m.org_id=o.id WHERE m.user_id=$1 ORDER BY o.created_at", [user.id]);
  return Response.json(rows);
}
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const p = z.object({ name: z.string().trim().min(2).max(80) }).safeParse(await req.json());
  if (!p.success) return Response.json({ error: "Team names need 2 to 80 characters." }, { status: 400 });
  const owned = await pool.query("SELECT count(*)::int AS n FROM organizations WHERE owner_id=$1", [user.id]);
  if (owned.rows[0].n >= 5) return Response.json({ error: "You can own up to 5 teams." }, { status: 409 });
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const { rows } = await c.query("INSERT INTO organizations(name, owner_id) VALUES ($1,$2) RETURNING id, name", [p.data.name, user.id]);
    await c.query("INSERT INTO org_members(org_id,user_id,role) VALUES ($1,$2,'owner')", [rows[0].id, user.id]);
    await c.query("COMMIT");
    await audit("org.create", user.id, rows[0].id);
    return Response.json({ ...rows[0], role: "owner" }, { status: 201 });
  } catch (e) { await c.query("ROLLBACK"); throw e; } finally { c.release(); }
}
