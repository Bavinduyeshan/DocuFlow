import { cookies } from "next/headers";
import { pool } from "@/lib/db";
import { startSession } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { APP_URL } from "@/lib/mail";
const fail = () => Response.redirect(`${APP_URL}/login?sso=error`, 303);
export async function GET(req: Request) {
  const { OIDC_ISSUER: iss, OIDC_CLIENT_ID: cid, OIDC_CLIENT_SECRET: sec } = process.env;
  const jar = await cookies(); const saved = jar.get("sso")?.value; jar.delete("sso");
  const q = new URL(req.url).searchParams; const code = q.get("code");
  if (!iss || !cid || !sec || !saved || !code) return fail();
  const { state, verifier } = JSON.parse(saved);
  if (q.get("state") !== state) return fail();
  try {
    const disc = await (await fetch(`${iss.replace(/\/$/, "")}/.well-known/openid-configuration`)).json();
    const tok = await fetch(disc.token_endpoint, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: `${APP_URL}/api/auth/sso/callback`, client_id: cid, client_secret: sec, code_verifier: verifier }) });
    if (!tok.ok) return fail();
    const info = await (await fetch(disc.userinfo_endpoint, { headers: { Authorization: `Bearer ${(await tok.json()).access_token}` } })).json();
    if (!info.email || info.email_verified !== true) return fail(); // only trust verified addresses
    const email = String(info.email).toLowerCase();
    let { rows } = await pool.query("SELECT id FROM users WHERE email=$1", [email]);
    if (!rows[0]) rows = (await pool.query("INSERT INTO users(email,name,email_verified_at) VALUES ($1,$2,now()) RETURNING id", [email, String(info.name ?? email).slice(0, 80)])).rows;
    await startSession(rows[0].id); await audit("login_sso", rows[0].id);
    return Response.redirect(`${APP_URL}/`, 303);
  } catch { return fail(); }
}
