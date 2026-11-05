import { pool } from "@/lib/db";
import { audit } from "@/lib/audit";
import { verifyStripeSignature } from "@/lib/stripe";
export async function POST(req: Request) {
  const payload = await req.text(); const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !verifyStripeSignature(payload, req.headers.get("stripe-signature"), secret)) return Response.json({ error: "Invalid signature." }, { status: 400 });
  const ev = JSON.parse(payload); const o = ev.data?.object ?? {};
  if (ev.type === "checkout.session.completed" && ["pro", "team"].includes(o.metadata?.plan) && /^[0-9a-f-]{36}$/.test(o.client_reference_id ?? "")) {
    await pool.query("UPDATE users SET plan=$2, stripe_customer_id=$3 WHERE id=$1", [o.client_reference_id, o.metadata.plan, o.customer ?? null]);
    await audit("plan.change", o.client_reference_id, null, { plan: o.metadata.plan });
  } else if (ev.type === "customer.subscription.deleted" && o.customer) {
    const { rows } = await pool.query("UPDATE users SET plan='free' WHERE stripe_customer_id=$1 RETURNING id", [o.customer]);
    if (rows[0]) await audit("plan.change", rows[0].id, null, { plan: "free" });
  }
  return Response.json({ received: true });
}
