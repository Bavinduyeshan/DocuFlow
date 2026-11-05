import { z } from "zod";
const Arch = z.object({
  nodes: z.array(z.object({ id: z.string(), name: z.string().max(80), kind: z.enum(["gateway","service","database","broker"]), port: z.number().int().min(1).max(65535).optional(), x: z.number(), y: z.number() })).max(200),
  edges: z.array(z.object({ from: z.string(), to: z.string(), protocol: z.enum(["REST","gRPC","Kafka","SQL"]) })).max(500),
});
const Erd = z.object({ tables: z.array(z.object({ name: z.string().max(80), cols: z.array(z.object({ name: z.string().max(80), type: z.string().max(40), pk: z.boolean(), nullable: z.boolean(), unique: z.boolean(), ref: z.string().max(170) })).max(100) })).max(100) });
const Mermaid = z.object({ source: z.string().max(20000) });
export const schemas = { architecture: Arch, erd: Erd, mermaid: Mermaid } as const;
