import { randomBytes, scrypt as _scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const scrypt = promisify(_scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
export async function hashPassword(pw: string) { const salt = randomBytes(16); return `${salt.toString("hex")}:${(await scrypt(pw, salt, 64)).toString("hex")}`; }
export async function verifyPassword(pw: string, stored: string | null) {
  if (!stored) return false;
  const [s, k] = stored.split(":");
  return timingSafeEqual(await scrypt(pw, Buffer.from(s, "hex"), 64), Buffer.from(k, "hex"));
}
