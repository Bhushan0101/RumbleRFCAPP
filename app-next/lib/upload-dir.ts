// Resolves where uploaded files live. On Render we point this at a directory
// under the existing persistent disk mount (set `UPLOADS_DIR` in the service
// env). Locally the files land in `public/uploads/` so `next dev` serves them
// directly.
import { join } from "node:path";

export function uploadsDir(): string {
  const override = process.env.UPLOADS_DIR;
  if (override && override.trim().length > 0) return override;
  return join(process.cwd(), "public", "uploads");
}

/** Absolute directory for a section (e.g. "fighters", "tickets"). */
export function uploadsDirFor(section: string): string {
  return join(uploadsDir(), section);
}

/** Absolute path of a specific file within a section. */
export function uploadsPathFor(section: string, filename: string): string {
  return join(uploadsDirFor(section), filename);
}

/** Public URL (served by app/uploads/[...path]/route.ts in prod, or by
 *  Next's static handler in dev when files live under public/). */
export function uploadsPublicUrl(section: string, filename: string): string {
  return `/uploads/${section}/${filename}`;
}
