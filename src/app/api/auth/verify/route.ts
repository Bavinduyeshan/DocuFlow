import { pool } from "@/lib/db";
import { consumeToken } from "@/lib/tokens";
export async function GET(req: Request) {
  const uid = await consumeToken(new URL(req.url).searchParams.get("token") ?? "", "verify");
  if (uid) await pool.query("UPDATE users SET email_verified_at=now() WHERE id=$1", [uid]);
  return Response.redirect(new URL(uid ? "/login?verified=1" : "/login?verified=0", req.url), 303);
}
