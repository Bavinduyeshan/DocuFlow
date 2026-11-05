import { pool } from "./db";
export const PLANS = { free: { label: "Free", price: 0, conversions: 20, ai: 20 }, pro: { label: "Pro", price: 19, conversions: 500, ai: 200 }, team: { label: "Team", price: 49, conversions: 2000, ai: 1000 } } as const;
export type PlanId = keyof typeof PLANS;
export async function usage(userId: string) {
  const { rows } = await pool.query(`SELECT u.plan,
    (SELECT count(*)::int FROM conversion_jobs WHERE owner_id=u.id AND created_at >= date_trunc('month', now())) AS conversions,
    (SELECT count(*)::int FROM ai_usage WHERE user_id=u.id AND at >= date_trunc('month', now())) AS ai FROM users u WHERE u.id=$1`, [userId]);
  const plan = (rows[0].plan in PLANS ? rows[0].plan : "free") as PlanId;
  return { plan, limits: PLANS[plan], conversions: rows[0].conversions as number, ai: rows[0].ai as number };
}
export async function checkQuota(userId: string) { const u = await usage(userId); return { ok: u.conversions < u.limits.conversions, limit: u.limits.conversions }; }
