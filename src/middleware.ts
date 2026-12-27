import { NextRequest, NextResponse } from "next/server";
import { createLimiter } from "@/lib/ratelimit";
import { log } from "@/lib/log";

const limiter = createLimiter();
const NO_STORE = { "Cache-Control": "private, no-store" };

async function digest(s: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
}

/** Constant-time comparison (compares fixed-length hashes) so response time does not leak the password. */
async function safeEqual(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

function givenPassword(header: string): string | null {
  if (!header.startsWith("Basic ")) return null;
  try {
    const decoded = atob(header.slice(6));
    return decoded.slice(decoded.indexOf(":") + 1);
  } catch {
    return null; // malformed header must not cause a 500
  }
}

/**
 * Temporary gate until real auth (Supabase, MFA) is built.
 * Fails closed: if APP_PASSWORD is not set, every request is refused (except /api/health, which reveals nothing).
 */
export async function middleware(req: NextRequest) {
  if (req.nextUrl.pathname === "/api/health") return NextResponse.next();

  const password = process.env.APP_PASSWORD;
  if (!password) {
    log("error", "auth.not_configured");
    return new NextResponse("AMINA OS is locked: APP_PASSWORD is not configured.", { status: 503, headers: NO_STORE });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const wait = limiter.blocked(ip);
  if (wait > 0) {
    log("warn", "auth.rate_limited", { ip });
    return new NextResponse("Too many failed attempts. Try again later.", {
      status: 429,
      headers: { ...NO_STORE, "Retry-After": String(wait) },
    });
  }

  const given = givenPassword(req.headers.get("authorization") ?? "");
  if (given !== null && (await safeEqual(given, password))) {
    limiter.reset(ip);
    return NextResponse.next();
  }

  if (given !== null) { limiter.fail(ip); log("warn", "auth.failed", { ip }); }
  return new NextResponse("Authentication required", {
    status: 401,
    headers: { ...NO_STORE, "WWW-Authenticate": 'Basic realm="AMINA OS"' },
  });
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
