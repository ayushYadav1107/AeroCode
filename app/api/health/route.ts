import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** For uptime monitors. Says whether the app can reach its database, and nothing else. */
export async function GET() {
  try {
    await db.$runCommandRaw({ ping: 1 });
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Health check failed:", error);
    return Response.json({ ok: false }, { status: 503 });
  }
}
