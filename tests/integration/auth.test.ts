import { describe, it, expect, vi } from "vitest";
import pg from "pg";
import { sendMail } from "@/lib/mail";
import { getUser } from "@/lib/auth";
import { createToken } from "@/lib/tokens";
import { req, register, login, jar, PASSWORD } from "./helpers";
const db = () => new pg.Pool({ connectionString: process.env.DATABASE_URL });
const tokenIn = () => vi.mocked(sendMail).mock.calls.at(-1)![2].match(/token=([a-f0-9]{64})/)![1];
describe("registration", () => {
  it("creates an account and signs in", async () => { await register("a@x.dev"); expect((await getUser())?.email).toBe("a@x.dev"); });
  it("rejects duplicate emails and short passwords", async () => {
    const { POST } = await import("@/app/api/auth/register/route");
    await register("a@x.dev"); jar.clear();
    expect((await POST(req("/r", "POST", { name: "T", email: "A@x.dev", password: PASSWORD }))).status).toBe(409);
    expect((await POST(req("/r", "POST", { name: "T", email: "b@x.dev", password: "short" }))).status).toBe(400);
  });
});
describe("login", () => {
  it("gives the same error for a wrong password and an unknown user", async () => {
    await register("a@x.dev");
    const [a, b] = [await login("a@x.dev", "nope-nope-nope", "10.0.0.1"), await login("ghost@x.dev", "nope-nope-nope", "10.0.0.2")];
    expect(a.status).toBe(401); expect(b.status).toBe(401);
    expect(await a.json()).toEqual(await b.json());
  });
  it("locks out after 5 failures, even with the right password", async () => {
    await register("a@x.dev");
    for (let i = 0; i < 5; i++) expect((await login("a@x.dev", "wrong-password", "10.0.0.3")).status).toBe(401);
    const locked = await login("a@x.dev", PASSWORD, "10.0.0.3");
    expect(locked.status).toBe(429); expect(locked.headers.get("Retry-After")).toBe("900");
  });
  it("does not lock out unrelated users on other addresses", async () => {
    await register("a@x.dev"); await register("b@x.dev");
    for (let i = 0; i < 5; i++) await login("a@x.dev", "wrong-password", "10.0.0.4");
    expect((await login("b@x.dev", PASSWORD, "10.0.0.5")).status).toBe(200);
  });
  it("resets the failure count after a successful login", async () => {
    await register("a@x.dev");
    for (let i = 0; i < 3; i++) await login("a@x.dev", "wrong-password", "10.0.0.6");
    expect((await login("a@x.dev", PASSWORD, "10.0.0.6")).status).toBe(200);
    for (let i = 0; i < 4; i++) expect((await login("a@x.dev", "wrong-password", "10.0.0.6")).status).toBe(401);
  });
  it("logout ends the session", async () => {
    const { POST } = await import("@/app/api/auth/logout/route");
    await register("a@x.dev"); await POST(req("/api/auth/logout", "POST"));
    expect(await getUser()).toBeNull();
  });
});
describe("password reset", () => {
  it("resets once, signs out old sessions and rejects token reuse", async () => {
    const { POST: forgot } = await import("@/app/api/auth/forgot/route"); const { POST: reset } = await import("@/app/api/auth/reset/route");
    await register("a@x.dev");
    expect((await forgot(req("/f", "POST", { email: "a@x.dev" }))).status).toBe(200);
    const token = tokenIn();
    expect((await reset(req("/r", "POST", { token, password: "brand-new-password" }))).status).toBe(200);
    expect(await getUser()).toBeNull();
    expect((await login("a@x.dev", "brand-new-password", "10.0.1.1")).status).toBe(200);
    expect((await login("a@x.dev", PASSWORD, "10.0.1.2")).status).toBe(401);
    expect((await reset(req("/r", "POST", { token, password: "another-new-password" }))).status).toBe(400);
  });
  it("answers the same for unknown emails and sends nothing", async () => {
    const { POST } = await import("@/app/api/auth/forgot/route");
    vi.mocked(sendMail).mockClear();
    expect((await POST(req("/f", "POST", { email: "ghost@x.dev" }))).status).toBe(200);
    expect(sendMail).not.toHaveBeenCalled();
  });
  it("rejects expired tokens", async () => {
    const { POST: reset } = await import("@/app/api/auth/reset/route"); const p = db();
    await register("a@x.dev");
    const { rows } = await p.query("SELECT id FROM users WHERE email='a@x.dev'");
    const token = await createToken(rows[0].id, "reset", 60);
    await p.query("UPDATE email_tokens SET expires_at = now() - interval '1 minute'"); await p.end();
    expect((await reset(req("/r", "POST", { token, password: "brand-new-password" }))).status).toBe(400);
  });
  it("limits reset emails to 3 per hour per account", async () => {
    const { POST } = await import("@/app/api/auth/forgot/route");
    await register("a@x.dev"); await new Promise((r) => setTimeout(r, 100)); vi.mocked(sendMail).mockClear(); // let the signup verification email finish first
    for (let i = 0; i < 5; i++) await POST(req("/f", "POST", { email: "a@x.dev" }));
    expect(sendMail).toHaveBeenCalledTimes(3);
  });
});
describe("email verification", () => {
  it("verifies the address from the emailed link", async () => {
    const { GET } = await import("@/app/api/auth/verify/route"); const p = db();
    vi.mocked(sendMail).mockClear(); await register("a@x.dev"); await new Promise((r) => setTimeout(r, 100));
    const res = await GET(req(`/api/auth/verify?token=${tokenIn()}`));
    expect(res.status).toBe(303); expect(res.headers.get("location")).toContain("verified=1");
    expect((await p.query("SELECT email_verified_at FROM users WHERE email='a@x.dev'")).rows[0].email_verified_at).not.toBeNull();
    expect((await GET(req("/api/auth/verify?token=" + "0".repeat(64)))).headers.get("location")).toContain("verified=0"); await p.end();
  });
});
