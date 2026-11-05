import { describe, it, expect } from "vitest";
import { validate } from "@/lib/architecture";
const svc = (id: string) => ({ id, name: id, kind: "service" });
describe("architecture validation", () => {
  it("accepts a clean architecture", () => { expect(validate([svc("a"), svc("b")], [{ from: "a", to: "b", protocol: "REST" }])).toEqual([]); });
  it("detects circular dependencies", () => { expect(validate([svc("a"), svc("b")], [{ from: "a", to: "b", protocol: "REST" }, { from: "b", to: "a", protocol: "gRPC" }]).join(" ")).toMatch(/Circular/); });
  it("ignores database links when looking for cycles", () => {
    const n = [svc("a"), { id: "db", name: "db", kind: "database" }];
    expect(validate(n, [{ from: "a", to: "db", protocol: "SQL" }, { from: "db", to: "a", protocol: "SQL" }])).toEqual([]);
  });
  it("flags connections to missing nodes", () => { expect(validate([svc("a")], [{ from: "a", to: "ghost", protocol: "REST" }]).join(" ")).toMatch(/missing node/); });
  it("flags services with no connections", () => { expect(validate([svc("lonely")], []).join(" ")).toMatch(/no connections/); });
});
