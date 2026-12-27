export const dynamic = "force-dynamic";

/** Liveness probe for uptime monitors. Reveals nothing about configuration or data. */
export function GET() {
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
