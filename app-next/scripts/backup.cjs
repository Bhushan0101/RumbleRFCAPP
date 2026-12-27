// Daily production DB + uploads backup to Cloudflare R2.
//
// Intended to run as a Render Cron Job (or `node scripts/backup.cjs` one-off
// from the shell). Uploads a timestamped .tar.gz of the SQLite DB + uploads
// directory to the configured R2 bucket.
//
// Required env vars (all set in the Render Cron Job, NEVER in code):
//   R2_ENDPOINT           — e.g. https://<accountid>.r2.cloudflarestorage.com
//   R2_BUCKET             — e.g. wuco-backups
//   R2_ACCESS_KEY_ID      — from the API token
//   R2_SECRET_ACCESS_KEY  — from the API token
//   DATABASE_URL          — file:… (inherited from service)
//   UPLOADS_DIR           — absolute path (inherited from service)
//
// Optional:
//   R2_PREFIX             — defaults to "prod"
//
// Retention: not handled here. Set a Lifecycle rule on the R2 bucket to
// expire objects after N days (Cloudflare → R2 → bucket → Settings →
// Lifecycle → Add rule, expire after 30 days, prefix "prod/").

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execSync } = require("node:child_process");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");

function need(name) {
  const v = process.env[name];
  if (!v) {
    console.error(`[backup] missing required env var: ${name}`);
    process.exit(1);
  }
  return v;
}

async function main() {
  const endpoint = need("R2_ENDPOINT");
  const bucket = need("R2_BUCKET");
  const accessKeyId = need("R2_ACCESS_KEY_ID");
  const secretAccessKey = need("R2_SECRET_ACCESS_KEY");
  const prefix = (process.env.R2_PREFIX || "prod").replace(/^\/+|\/+$/g, "");

  const dbUrl = need("DATABASE_URL");
  const dbMatch = dbUrl.match(/^file:(.+)$/);
  if (!dbMatch) {
    console.error(`[backup] DATABASE_URL must be a file: URL, got ${dbUrl}`);
    process.exit(1);
  }
  const dbPath = dbMatch[1];
  if (!fs.existsSync(dbPath)) {
    console.error(`[backup] DB not found at ${dbPath}`);
    process.exit(1);
  }
  const uploadsDir = process.env.UPLOADS_DIR || "";

  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\..+$/, "")
    .replace("T", "-");
  const archiveName = `wuco-${stamp}.tar.gz`;
  const tmpArchive = path.join(os.tmpdir(), archiveName);

  // Build the archive. We tar the DB + uploads from their real paths without
  // mounting a staging directory — tar preserves the relative layout.
  // If the uploads dir doesn't exist yet, skip it silently (fresh service).
  const parts = [];
  parts.push(`-C`);
  parts.push(path.dirname(dbPath));
  parts.push(path.basename(dbPath));
  if (uploadsDir && fs.existsSync(uploadsDir)) {
    parts.push(`-C`);
    parts.push(path.dirname(uploadsDir));
    parts.push(path.basename(uploadsDir));
  }
  const cmd = ["tar", "-czf", tmpArchive, ...parts]
    .map((a) => `'${a.replace(/'/g, "'\\''")}'`)
    .join(" ");
  console.log(`[backup] creating archive at ${tmpArchive}`);
  execSync(cmd, { stdio: "inherit" });

  const stat = fs.statSync(tmpArchive);
  console.log(`[backup] archive size: ${(stat.size / 1024 / 1024).toFixed(2)} MB`);

  const client = new S3Client({
    region: "auto",
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: false,
  });

  const key = `${prefix}/${archiveName}`;
  const body = fs.createReadStream(tmpArchive);
  console.log(`[backup] uploading to s3://${bucket}/${key}`);
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: "application/gzip",
      ContentLength: stat.size,
    }),
  );
  console.log(`[backup] upload complete`);

  // Local cleanup — don't fill /tmp on consecutive runs.
  try {
    fs.unlinkSync(tmpArchive);
  } catch {}

  console.log(`[backup] done ✓`);
}

main().catch((e) => {
  console.error(`[backup] failed:`, e);
  process.exit(1);
});
