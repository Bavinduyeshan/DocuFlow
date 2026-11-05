import { z } from "zod";
import { pool } from "@/lib/db";
import { hashPassword, startSession } from "@/lib/auth";
import { createToken } from "@/lib/tokens";
import { sendMail, APP_URL } from "@/lib/mail";
const Body = z.object({ name: z.string().trim().min(1).max(80), email: z.string().trim().toLowerCase().email(), password: z.string().min(10, "Use at least 10 characters.").max(200) });
export async function POST(req: Request) {
  const p = Body.safeParse(await req.json());
  if (!p.success) return Response.json({ error: p.error.issues[0].message }, { status: 400 });
  try {
    const { rows } = await pool.query("INSERT INTO users(email,name,password_hash) VALUES ($1,$2,$3) RETURNING id", [p.data.email, p.data.name, await hashPassword(p.data.password)]);
    await startSession(rows[0].id);
    createToken(rows[0].id, "verify", 60 * 24).then((t) => sendMail(p.data.email, "Verify your DocuFlow email", `Confirm your email:\n${APP_URL}/api/auth/verify?token=${t}`)).catch((e) => console.error("mail failed", e));
    return Response.json({ ok: true }, { status: 201 });
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return Response.json({ error: "An account with this email already exists. Sign in instead." }, { status: 409 });
    throw e;
  }
}
