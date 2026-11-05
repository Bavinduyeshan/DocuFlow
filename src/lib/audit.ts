import { pool } from "./db";
export async function audit(action: string, userId: string | null, orgId: string | null = null, meta: object = {}) {
  await pool.query("INSERT INTO audit_events(user_id,org_id,action,meta) VALUES ($1,$2,$3,$4)", [userId, orgId, action, meta]).catch((e) => console.error("audit failed", e));
}
