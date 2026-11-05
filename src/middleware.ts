import { NextRequest, NextResponse } from "next/server";
const PUBLIC = ["/icon.svg", "/login", "/welcome", "/forgot", "/reset"];
export function middleware(req: NextRequest) {
  const p = req.nextUrl.pathname;
  if (PUBLIC.includes(p) || req.cookies.get("session")) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", req.url));
}
export const config = { matcher: ["/((?!api|_next|favicon.ico).*)"] };
