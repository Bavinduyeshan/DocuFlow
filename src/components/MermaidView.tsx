"use client";
import { useEffect, useState } from "react";
export default function MermaidView({ source }: { source: string }) {
  const [svg, setSvg] = useState(""); const [err, setErr] = useState(false);
  useEffect(() => {
    let dead = false;
    const t = setTimeout(async () => {
      try {
        const m = (await import("mermaid")).default;
        m.initialize({ startOnLoad: false, securityLevel: "strict" });
        const r = await m.render("v" + Math.random().toString(36).slice(2), source);
        if (!dead) { setSvg(r.svg); setErr(false); }
      } catch { if (!dead) setErr(true); }
    }, 300);
    return () => { dead = true; clearTimeout(t); };
  }, [source]);
  return (<div className="overflow-auto rounded-xl border bg-white p-4">{err && <p role="alert" className="text-sm text-red-600">This schema can not be drawn yet. Check table and column names.</p>}{svg && <div dangerouslySetInnerHTML={{ __html: svg }} />}</div>);
}
