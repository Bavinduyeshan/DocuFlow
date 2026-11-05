import { pool } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { diagramAccess } from "@/lib/diagram-access";
// Live updates: pushes the diagram version whenever it changes so open editors can reload.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(); const { id } = await params;
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  if (!(await diagramAccess(id, user.id))) return Response.json({ error: "Diagram not found." }, { status: 404 });
  const enc = new TextEncoder(); let timer: ReturnType<typeof setInterval>; let last = -1;
  const stream = new ReadableStream({
    async start(c) {
      const tick = async () => { try { const v = (await pool.query("SELECT version FROM diagrams WHERE id=$1", [id])).rows[0]?.version; if (v !== last) { last = v; c.enqueue(enc.encode(`data: ${JSON.stringify({ version: v })}\n\n`)); } } catch {} };
      await tick(); timer = setInterval(tick, 2000);
      req.signal.addEventListener("abort", () => { clearInterval(timer); try { c.close(); } catch {} });
    },
    cancel() { clearInterval(timer); },
  });
  return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" } });
}
