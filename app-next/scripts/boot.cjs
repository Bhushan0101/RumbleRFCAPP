// Server bootstrap: run on every container start.
// Applies Prisma migrations against the SQLite file on the persistent disk,
// then seeds a baseline dataset if the DB is empty.
//
// Rendered as plain Node + CommonJS so it works without needing tsx/ts-node.

const { execSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

// Make sure we run everything from the Next.js app's directory, regardless
// of where Render actually invokes us from. The `__dirname` of this file is
// always .../app-next/scripts, so the app root is one level up.
const appRoot = path.resolve(__dirname, "..");
process.chdir(appRoot);
console.log(`[boot] working dir: ${process.cwd()}`);

// Ensure the directory for the SQLite file exists.
// Render mounts the persistent disk at prisma/data on this project; locally
// the dir may not exist yet.
const dbUrl = process.env.DATABASE_URL || "";
const match = dbUrl.match(/^file:(.+)$/);
if (match) {
  const dbPath = match[1].startsWith("/")
    ? match[1]
    : path.resolve(appRoot, match[1]);
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    console.log(`[boot] creating DB directory: ${dir}`);
    fs.mkdirSync(dir, { recursive: true });
  }
}

function run(cmd) {
  console.log(`\n$ ${cmd}`);
  execSync(cmd, { stdio: "inherit" });
}

async function main() {
  // 1. Apply migrations against whatever DATABASE_URL points to.
  //    This is safe to re-run on every start — Prisma skips already-applied migrations.
  console.log("[boot] applying Prisma migrations…");
  try {
    run("npx prisma migrate deploy");
  } catch (e) {
    console.error("[boot] prisma migrate deploy failed:", e.message);
    process.exit(1);
  }

  // 2. Idempotent seed: only run if the DB is empty (no portal_users yet).
  //    Reseeding every boot would reset admin passwords, which is bad.
  const { PrismaClient } = require("@prisma/client");
  const prisma = new PrismaClient();
  try {
    const existingUsers = await prisma.portalUser.count();
    if (existingUsers === 0) {
      console.log("[boot] empty DB detected — running seed…");
      await prisma.$disconnect();
      run("node ./scripts/seed-prod.cjs");
    } else {
      console.log(`[boot] DB already has ${existingUsers} users — skipping seed`);
      await prisma.$disconnect();
    }
  } catch (e) {
    console.error("[boot] seed check failed:", e.message);
    await prisma.$disconnect();
    // Non-fatal — the server can still start even if seed check fails.
  }

  // 3. Start the backup scheduler as a detached child so a crash in cron
  //    land can't bring down the Next.js server. Only when R2 creds exist —
  //    skip silently in local dev where no backup target is configured.
  if (process.env.R2_ENDPOINT && process.env.R2_BUCKET && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY) {
    const { spawn } = require("node:child_process");
    console.log("[boot] starting backup scheduler…");
    const sched = spawn("node", ["./scripts/schedule-backup.cjs"], {
      stdio: "inherit",
      env: process.env,
      detached: false,
    });
    sched.on("error", (err) => {
      console.error("[boot] scheduler spawn failed:", err);
    });
  } else {
    console.log("[boot] R2 creds absent — backup scheduler not started");
  }

  // 4. Invite eligible C/B/A fighters to submit their missing professional
  // record. The worker marks each delivery, so it does not send daily spam.
  if (process.env.WUCO_ZEPTOMAIL_API_KEY) {
    const { spawn } = require("node:child_process");
    console.log("[boot] starting professional-record reminder scheduler…");
    const scheduler = spawn("node", ["./scripts/schedule-professional-record-reminders.cjs"], {
      stdio: "inherit",
      env: process.env,
      detached: false,
    });
    scheduler.on("error", (err) => {
      console.error("[boot] professional-record scheduler spawn failed:", err);
    });
  } else {
    console.log("[boot] ZeptoMail key absent — professional-record reminders not started");
  }

  // 5. Hand off to the Next.js server.
  console.log("[boot] starting Next.js…");
  // Use execSync so `next start` inherits stdio and the Render log stream.
  // This blocks forever — correct behaviour for a server process.
  run(`npx next start -p ${process.env.PORT || 3000} -H ${process.env.HOSTNAME || "0.0.0.0"}`);
}

main().catch((e) => {
  console.error("[boot] fatal:", e);
  process.exit(1);
});
