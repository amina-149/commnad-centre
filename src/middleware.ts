import { NextRequest, NextResponse } from "next/server";

/**
 * Temporary gate until real auth (Supabase, MFA) is built.
 * Fails closed: if APP_PASSWORD is not set, every request is refused.
 */
export function middleware(req: NextRequest) {
  const password = process.env.APP_PASSWORD;
  if (!password) return new NextResponse("AMINA OS is locked: APP_PASSWORD is not configured.", { status: 503 });
  const header = req.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    const decoded = atob(header.slice(6));
    const given = decoded.slice(decoded.indexOf(":") + 1);
    if (given === password) return NextResponse.next();
  }
  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="AMINA OS"' },
  });
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
