// Liveness/readiness probe for Render's zero-downtime deploys.
//
// Returns 200 only when the server can also talk to the DB — this avoids
// shifting traffic to a new container that booted but can't query.
//
// Deliberately minimal: 200 { ok: true } on success, 503 on failure.
// Never leaks error details to the public.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    // Trivial read to prove the Prisma client + SQLite file both work.
    // `SELECT 1` is cheap; it doesn't touch any user data.
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      { ok: true },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { ok: false },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
