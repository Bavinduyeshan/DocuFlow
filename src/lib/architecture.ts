type N = { id: string; name: string; kind: string };
type E = { from: string; to: string; protocol: string };
export function validate(n: N[], e: E[]) {
  const ids = new Set(n.map((x) => x.id)); const out: string[] = [];
  e.forEach((x) => { if (!ids.has(x.from) || !ids.has(x.to)) out.push(`Connection ${x.from} → ${x.to} points to a missing node.`); });
  const adj = new Map<string, string[]>(); e.filter((x) => x.protocol !== "SQL").forEach((x) => adj.set(x.from, [...(adj.get(x.from) ?? []), x.to]));
  const state = new Map<string, number>();
  const dfs = (id: string, path: string[]): void => {
    if (state.get(id) === 1) { out.push(`Circular dependency: ${[...path.slice(path.indexOf(id)), id].join(" → ")}`); return; }
    if (state.get(id) === 2) return; state.set(id, 1);
    (adj.get(id) ?? []).forEach((t) => dfs(t, [...path, id])); state.set(id, 2);
  };
  n.forEach((x) => dfs(x.id, []));
  n.filter((x) => x.kind === "service" && !e.some((c) => c.from === x.id || c.to === x.id)).forEach((x) => out.push(`${x.name} has no connections.`));
  return out;
}
