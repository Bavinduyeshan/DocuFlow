import { getUser } from "@/lib/auth";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { pool } from "@/lib/db";
import { inPath } from "@/lib/storage";
import { checkQuota } from "@/lib/plans";
const Target = z.enum(["pdf", "docx", "md", "txt", "html", "png", "xlsx", "pptx", "zip"]);
const MAX = 100 * 1024 * 1024;
export async function GET() {
  const user = await getUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const { rows } = await pool.query("SELECT id,file_name,source_fmt,target_fmt,size_bytes,status,progress,error FROM conversion_jobs WHERE owner_id=$1 ORDER BY created_at DESC LIMIT 50", [user.id]);
  return Response.json(rows);
}
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const quota = await checkQuota(user.id);
  if (!quota.ok) return Response.json({ error: `You have used all ${quota.limit} conversions in your plan this month. Upgrade for more.` }, { status: 402 });
  const form = await req.formData();
  const file = form.get("file"); const target = Target.safeParse(form.get("target"));
  if (!(file instanceof File) || !target.success) return Response.json({ error: "A file and a valid target format are required." }, { status: 400 });
  if (file.size > MAX) return Response.json({ error: "Files must be 100 MB or smaller." }, { status: 413 });
  const id = randomUUID();
  const ext = (path.extname(file.name).slice(1) || "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8);
  const dest = inPath(id, ext);
  await mkdir(path.dirname(dest), { recursive: true });
  const buf = Buffer.from(await file.arrayBuffer());
  const MAGIC: Record<string, string> = { pdf: "25504446", png: "89504e47", jpg: "ffd8ff", jpeg: "ffd8ff" };
  if (MAGIC[ext] && !buf.subarray(0, 4).toString("hex").startsWith(MAGIC[ext])) return Response.json({ error: `This file is not a valid .${ext}.` }, { status: 415 });
  await writeFile(dest, buf);
  const { rows } = await pool.query("INSERT INTO conversion_jobs(id,file_name,source_fmt,target_fmt,size_bytes,input_path,owner_id) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id,file_name,status", [id, file.name.slice(0, 255), ext, target.data, file.size, dest, user.id]);
  return Response.json(rows[0], { status: 201 });
}
