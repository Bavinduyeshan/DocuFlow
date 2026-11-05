import { pool } from "./db";
import { roleOf, isUuid } from "./orgs";
export async function diagramAccess(id: string, userId: string) {
  if (!isUuid(id)) return null;
  const { rows } = await pool.query("SELECT id,type,graph,version,owner_id,org_id FROM diagrams WHERE id=$1", [id]);
  const d = rows[0]; if (!d) return null;
  const mine = d.owner_id === userId; const role = mine ? "owner" : d.org_id ? await roleOf(d.org_id, userId) : null;
  return role ? { d, canEdit: ["owner", "admin", "editor"].includes(role) } : null;
}
