import { expect } from "vitest";
import { jar } from "./cookies";
export const req = (url: string, method = "GET", body?: unknown, headers: Record<string, string> = {}) =>
  new Request("http://localhost" + url, { method, headers: { "Content-Type": "application/json", ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
export const PASSWORD = "a-long-password";
/** Registers a user and returns that user's cookie snapshot. Use as(snapshot) to act as them. */
export async function register(email: string) {
  const { POST } = await import("@/app/api/auth/register/route");
  jar.clear();
  const res = await POST(req("/api/auth/register", "POST", { name: "Test", email, password: PASSWORD }));
  expect(res.status).toBe(201);
  return jar.save();
}
export const as = (s: Map<string, string>) => jar.restore(s);
export async function login(email: string, password: string, ip: string) {
  const { POST } = await import("@/app/api/auth/login/route");
  return POST(req("/api/auth/login", "POST", { email, password }, { "x-forwarded-for": ip }));
}
export { jar };
