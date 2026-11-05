import { describe, it, expect } from "vitest";
import { parseSql, toSql, id, type Table } from "@/lib/erd";
const DDL = `CREATE TABLE patients (id uuid PRIMARY KEY, full_name text NOT NULL, email varchar(255) UNIQUE);
CREATE TABLE appointments (id uuid, patient_id uuid NOT NULL REFERENCES patients(id), fee numeric(12,2), PRIMARY KEY (id));`;
describe("parseSql", () => {
  const t = parseSql(DDL);
  it("reads tables and column types", () => { expect(t.map((x) => x.name)).toEqual(["patients", "appointments"]); expect(t[0].cols[2].type).toBe("varchar(255)"); expect(t[1].cols[2].type).toBe("numeric(12,2)"); });
  it("reads column and table-level primary keys", () => { expect(t[0].cols[0]).toMatchObject({ pk: true, nullable: false }); expect(t[1].cols[0].pk).toBe(true); });
  it("reads nullability, unique and foreign keys", () => { expect(t[0].cols[1].nullable).toBe(false); expect(t[0].cols[2]).toMatchObject({ unique: true, nullable: true }); expect(t[1].cols[1].ref).toBe("patients.id"); });
  it("returns nothing for text without CREATE TABLE", () => { expect(parseSql("SELECT 1;")).toEqual([]); });
});
describe("toSql", () => {
  it("round-trips imported DDL without issues", () => {
    const { sql, issues } = toSql(parseSql(DDL));
    expect(issues).toEqual([]);
    expect(sql).toContain("PRIMARY KEY (id)");
    expect(sql).toContain("FOREIGN KEY (patient_id) REFERENCES patients(id)");
  });
  it("reports a missing primary key and a dangling foreign key", () => {
    const tables: Table[] = [{ name: "a", cols: [{ name: "b_id", type: "uuid", pk: false, nullable: true, unique: false, ref: "b.id" }] }];
    const { issues } = toSql(tables);
    expect(issues.join(" ")).toMatch(/no primary key/);
    expect(issues.join(" ")).toMatch(/does not exist/);
  });
  it("sanitises identifiers so names cannot inject SQL", () => {
    expect(id('x"; DROP TABLE y; --')).toMatch(/^[a-z0-9_]+$/);
    const { sql } = toSql([{ name: 'x"; DROP TABLE y; --', cols: [{ name: "id", type: "uuid", pk: true, nullable: false, unique: false, ref: "" }] }]);
    expect(sql).not.toMatch(/;\s*drop/i);
  });
});
import { toMermaidEr } from "@/lib/erd";
describe("toMermaidEr", () => {
  const src = toMermaidEr(parseSql(DDL));
  it("draws entities with keys", () => { expect(src).toContain("erDiagram"); expect(src).toContain("uuid id PK"); expect(src).toContain("varchar email UK"); });
  it("draws relationships from foreign keys", () => { expect(src).toContain('patients ||--o{ appointments : "patient_id"'); });
});
