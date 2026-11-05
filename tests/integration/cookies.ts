const m = new Map<string, string>();
export const jar = {
  get: (n: string) => (m.has(n) ? { name: n, value: m.get(n)! } : undefined),
  set: (n: string, v: string) => { m.set(n, v); }, delete: (n: string) => { m.delete(n); },
  clear: () => m.clear(), save: () => new Map(m), restore: (s: Map<string, string>) => { m.clear(); s.forEach((v, k) => m.set(k, v)); },
};
