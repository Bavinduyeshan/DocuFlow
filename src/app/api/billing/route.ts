import { getUser } from "@/lib/auth";
import { usage, PLANS } from "@/lib/plans";
export async function GET() {
  const user = await getUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  return Response.json({ ...(await usage(user.id)), plans: PLANS, paymentsConnected: !!process.env.STRIPE_SECRET_KEY });
}
