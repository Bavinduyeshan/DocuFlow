import { z } from "zod";
import { getUser } from "@/lib/auth";
import * as ops from "@/lib/pdf-ops";
const Op = z.enum(["merge", "extract", "delete", "rotate", "reorder", "numbers", "watermark", "metadata"]);
const MAX_FILE = 25 * 1024 * 1024, MAX_FILES = 10;
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const form = await req.formData(); const op = Op.safeParse(form.get("operation"));
  const files = form.getAll("file").filter((f): f is File => f instanceof File);
  if (!op.success) return Response.json({ error: "Choose a valid operation." }, { status: 400 });
  if (!files.length || (op.data === "merge" ? files.length < 2 : files.length !== 1)) return Response.json({ error: op.data === "merge" ? "Choose at least two PDFs to merge." : "Choose one PDF." }, { status: 400 });
  if (files.length > MAX_FILES || files.some((f) => f.size > MAX_FILE)) return Response.json({ error: `Use up to ${MAX_FILES} files of 25 MB or less.` }, { status: 413 });
  const bytes = await Promise.all(files.map(async (f) => new Uint8Array(await f.arrayBuffer())));
  if (bytes.some((b) => Buffer.from(b.subarray(0, 4)).toString() !== "%PDF")) return Response.json({ error: "Only PDF files are supported." }, { status: 415 });
  const s = (k: string) => String(form.get(k) ?? "").slice(0, 200);
  try {
    const out = await ({
      merge: () => ops.merge(bytes), extract: () => ops.extract(bytes[0], s("pages")), delete: () => ops.remove(bytes[0], s("pages")), rotate: () => ops.rotate(bytes[0], s("pages"), Number(s("degrees"))),
      reorder: () => ops.reorder(bytes[0], s("pages")), numbers: () => ops.pageNumbers(bytes[0]), watermark: () => ops.watermark(bytes[0], s("text")), metadata: () => ops.setMetadata(bytes[0], { title: s("title"), author: s("author") }),
    }[op.data])();
    return new Response(Buffer.from(out), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${op.data}.pdf"` } });
  } catch (e) {
    return Response.json({ error: e instanceof ops.UserError ? e.message : "This PDF could not be processed." }, { status: 400 });
  }
}
