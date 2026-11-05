import { randomBytes, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { APP_URL } from "@/lib/mail";
export async function GET() {
  const { OIDC_ISSUER: iss, OIDC_CLIENT_ID: cid, OIDC_CLIENT_SECRET: sec } = process.env;
  if (!iss || !cid || !sec) return Response.json({ error: "Single sign-on is not configured." }, { status: 503 });
  const disc = await fetch(`${iss.replace(/\/$/, "")}/.well-known/openid-configuration`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (!disc?.authorization_endpoint) return Response.json({ error: "The identity provider is unavailable." }, { status: 502 });
  const state = randomBytes(16).toString("hex"), verifier = randomBytes(32).toString("base64url");
  (await cookies()).set("sso", JSON.stringify({ state, verifier }), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 600 });
  const u = new URL(disc.authorization_endpoint);
  Object.entries({ response_type: "code", client_id: cid, redirect_uri: `${APP_URL}/api/auth/sso/callback`, scope: "openid email profile", state, code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256" }).forEach(([k, v]) => u.searchParams.set(k, v));
  return Response.redirect(u.toString(), 302);
}
