import { getUser } from "@/lib/auth";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { pool } from "@/lib/db";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const { rows } = await pool.query("SELECT file_name,target_fmt,output_path FROM conversion_jobs WHERE id=$1 AND owner_id=$2 AND status='completed'", [id, user.id]);
  const j = rows[0];
  if (!j?.output_path) return Response.json({ error: "No converted file is available for this job." }, { status: 404 });
  const size = (await stat(j.output_path)).size;
  const name = j.file_name.replace(/\.[^.]+$/, "") + "." + j.target_fmt;
  return new Response(Readable.toWeb(createReadStream(j.output_path)) as ReadableStream, { headers: { "Content-Length": String(size), "Content-Disposition": `attachment; filename="${encodeURIComponent(name)}"` } });
}
