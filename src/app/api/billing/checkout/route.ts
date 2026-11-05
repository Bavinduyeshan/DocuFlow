import { z } from "zod";
import { getUser } from "@/lib/auth";
import { APP_URL } from "@/lib/mail";
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const p = z.object({ plan: z.enum(["pro", "team"]) }).safeParse(await req.json());
  const price = p.success ? process.env[`STRIPE_PRICE_${p.data.plan.toUpperCase()}`] : undefined;
  if (!p.success) return Response.json({ error: "Choose the Pro or Team plan." }, { status: 400 });
  if (!process.env.STRIPE_SECRET_KEY || !price) return Response.json({ error: "Payments are not configured." }, { status: 503 });
  const body = new URLSearchParams({ mode: "subscription", "line_items[0][price]": price, "line_items[0][quantity]": "1", success_url: `${APP_URL}/billing?paid=1`, cancel_url: `${APP_URL}/billing`, client_reference_id: user.id, "metadata[plan]": p.data.plan, customer_email: user.email });
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, "Content-Type": "application/x-www-form-urlencoded" }, body }).catch(() => null);
  const data = res?.ok ? await res.json() : null;
  return data?.url ? Response.json({ url: data.url }) : Response.json({ error: "The payment provider is unavailable. Try again shortly." }, { status: 502 });
}
