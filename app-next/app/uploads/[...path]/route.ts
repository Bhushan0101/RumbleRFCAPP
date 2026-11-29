import { NextRequest, NextResponse } from "next/server";
import { stat, readFile } from "node:fs/promises";
import { join, normalize, sep } from "node:path";
import { uploadsDir } from "@/lib/upload-dir";

export const dynamic = "force-dynamic";

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  if (!path || path.length === 0) {
    return new NextResponse("Not found", { status: 404 });
  }

  const base = uploadsDir();
  // Resolve the full path and make sure it stays INSIDE the uploads dir.
  // Guards against ../ traversal attempts.
  const safeRelative = normalize(path.join("/")).replace(/^(\.\.(\/|\\|$))+/g, "");
  const full = join(base, safeRelative);
  if (!full.startsWith(base + sep) && full !== base) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  try {
    const s = await stat(full);
    if (!s.isFile()) {
      return new NextResponse("Not found", { status: 404 });
    }
    const buf = await readFile(full);
    const ext = full.slice(full.lastIndexOf(".")).toLowerCase();
    const contentType = MIME[ext] ?? "application/octet-stream";
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(s.size),
        // Cache for an hour; filenames are unique (include timestamps) so
        // overwrites are rare and a short TTL keeps the browser snappy.
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
