import { pool } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { isUuid } from "@/lib/orgs";
import { toMarkdown, toDocx } from "@/lib/doc-export";
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(); const { id } = await params; if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const format = new URL(req.url).searchParams.get("format");
  if (format !== "md" && format !== "docx") return Response.json({ error: "Choose md or docx." }, { status: 400 });
  const d = isUuid(id) ? (await pool.query("SELECT title,content FROM documents WHERE id=$1 AND owner_id=$2", [id, user.id])).rows[0] : null;
  if (!d) return Response.json({ error: "Document not found." }, { status: 404 });
  const name = String(d.title).replace(/[^\w .-]/g, "_").slice(0, 80) || "document";
  const [body, type] = format === "md" ? [toMarkdown(d.title, d.content), "text/markdown; charset=utf-8"] : [await toDocx(d.title, d.content), "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
  return new Response(typeof body === "string" ? body : new Uint8Array(body), { headers: { "Content-Type": type, "Content-Disposition": `attachment; filename="${name}.${format}"` } });
}
