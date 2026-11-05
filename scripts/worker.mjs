// npm run converter:build once, then npm run worker. Needs Docker.
import pg from "pg";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, readFile, writeFile, copyFile } from "node:fs/promises";
import path from "node:path";
import { marked } from "marked";
const run = promisify(execFile);
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
const STORAGE = path.resolve(process.env.STORAGE_DIR ?? "./storage");
const IMAGE = process.env.CONVERTER_IMAGE ?? "docuflow-converter";
const OFFICE = ["doc", "docx", "xls", "xlsx", "ppt", "pptx", "odt", "rtf", "csv", "txt", "html"];
const PAIRS = { pdf: ["txt", "png", "docx", "xlsx", "pptx", "zip"], png: ["txt", "pdf"], jpg: ["txt", "pdf"], jpeg: ["txt", "pdf"], ...Object.fromEntries(OFFICE.map((s) => [s, ["pdf", "docx", "txt", "html"].filter((d) => d !== s)])) };
async function sandboxed(job, out) {
  const name = `docuflow-job-${job.id}`, src = job.source_fmt, dst = job.target_fmt;
  const args = ["run", "--rm", "--name", name, "--network", "none", "--memory", "1g", "--cpus", "1", "--pids-limit", "256", "--read-only", "--tmpfs", "/tmp:rw,size=512m",
    "--cap-drop", "ALL", "--security-opt", "no-new-privileges", "--user", `${process.getuid?.() ?? 1000}:${process.getgid?.() ?? 1000}`, "-e", "HOME=/tmp",
    "-v", `${job.input_path}:/work/in.${src}:ro`, "-v", `${path.dirname(out)}:/out`, IMAGE, "/convert.sh", src, dst, `/work/in.${src}`, `/out/${job.id}.${dst}`];
  try { await run("docker", args, { timeout: 150_000 }); }
  catch (e) { await run("docker", ["rm", "-f", name]).catch(() => {}); if (e.code === "ENOENT") throw new Error("The conversion sandbox is unavailable: Docker was not found on the worker machine.");
    throw new Error(e.stderr?.toString().trim().slice(-300) || "Conversion failed or timed out."); }
}
async function convert(job) {
  const out = path.join(STORAGE, "out", `${job.id}.${job.target_fmt}`);
  await mkdir(path.dirname(out), { recursive: true });
  const src = job.source_fmt, dst = job.target_fmt;
  if (src === "md" && dst === "html") await writeFile(out, await marked.parse(await readFile(job.input_path, "utf8")));
  else if (src === "md" && dst === "txt") await copyFile(job.input_path, out);
  else if (PAIRS[src]?.includes(dst)) await sandboxed(job, out);
  else throw new Error(`Converting ${src} to ${dst} is not supported.`);
  return out;
}
async function tick() {
  const { rows } = await pool.query(`UPDATE conversion_jobs SET status='processing', progress=10 WHERE id=(SELECT id FROM conversion_jobs WHERE status='queued' AND input_path IS NOT NULL ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1) RETURNING *`);
  const job = rows[0];
  if (!job) return false;
  try { await pool.query("UPDATE conversion_jobs SET status='completed', progress=100, output_path=$2 WHERE id=$1", [job.id, await convert(job)]); }
  catch (e) { await pool.query("UPDATE conversion_jobs SET status='failed', error=$2 WHERE id=$1", [job.id, String(e.message).slice(0, 500)]); }
  return true;
}
// Jobs stuck in 'processing' after a crash go back to the queue.
await pool.query("UPDATE conversion_jobs SET status='queued', progress=0 WHERE status='processing'");
console.log("Worker started");
for (;;) { if (!(await tick())) await new Promise((r) => setTimeout(r, 2000)); }
