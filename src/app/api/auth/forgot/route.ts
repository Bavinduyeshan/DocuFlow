import { z } from "zod";
import { pool } from "@/lib/db";
import { createToken } from "@/lib/tokens";
import { sendMail, APP_URL } from "@/lib/mail";
export async function POST(req: Request) {
  const p = z.object({ email: z.string().trim().toLowerCase().email() }).safeParse(await req.json());
  if (p.success) {
    const { rows } = await pool.query("SELECT id FROM users WHERE email=$1", [p.data.email]);
    const u = rows[0];
    if (u) {
      const { rows: r } = await pool.query("SELECT count(*)::int AS n FROM email_tokens WHERE user_id=$1 AND kind='reset' AND created_at > now() - interval '1 hour'", [u.id]);
      if (r[0].n < 3) { const t = await createToken(u.id, "reset", 60); await sendMail(p.data.email, "Reset your DocuFlow password", `Use this link within 1 hour:\n${APP_URL}/reset?token=${t}\n\nIf you didn't ask for this, ignore this email.`).catch((e) => console.error("mail failed", e)); }
    }
  }
  return Response.json({ ok: true }); // same answer whether or not the account exists
}
