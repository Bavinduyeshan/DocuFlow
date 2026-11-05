import { createHmac, timingSafeEqual } from "node:crypto";
/** Verifies a Stripe-Signature header (HMAC-SHA256 of "t.payload", 5 minute tolerance). */
export function verifyStripeSignature(payload: string, header: string | null, secret: string, now = Date.now()) {
  if (!header) return false;
  const parts = header.split(","); const t = parts.find((p) => p.startsWith("t="))?.slice(2); const sigs = parts.filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!t || !sigs.length || Math.abs(now / 1000 - Number(t)) > 300) return false;
  const exp = createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex");
  return sigs.some((s) => s.length === exp.length && timingSafeEqual(Buffer.from(s), Buffer.from(exp)));
}
