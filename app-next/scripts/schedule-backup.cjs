// Scheduled backup worker.
//
// Spawned by boot.cjs on container start. Fires scripts/backup.cjs once a
// day at 03:17 UTC (off the hour to avoid the per-hour cron herd). Child
// process isolation so a backup failure can't crash the Next.js server.
//
// All backup credentials live in the web service env — nothing here.

const cron = require("node-cron");
const { spawn } = require("node:child_process");
const path = require("node:path");

const SCHEDULE = process.env.BACKUP_CRON || "17 3 * * *"; // 03:17 UTC daily
const SCRIPT = path.resolve(__dirname, "backup.cjs");

function runBackup(reason) {
  console.log(`[schedule-backup] triggering (${reason}) at ${new Date().toISOString()}`);
  const child = spawn("node", [SCRIPT], {
    stdio: "inherit",
    env: process.env,
  });
  child.on("exit", (code) => {
    if (code === 0) console.log(`[schedule-backup] success`);
    else console.error(`[schedule-backup] backup.cjs exited with code ${code}`);
  });
  child.on("error", (err) => {
    console.error(`[schedule-backup] spawn error:`, err);
  });
}

if (!cron.validate(SCHEDULE)) {
  console.error(`[schedule-backup] invalid BACKUP_CRON: ${SCHEDULE}`);
  process.exit(0); // non-fatal — the server still runs without backups
}

console.log(`[schedule-backup] registered daily backup on "${SCHEDULE}" UTC`);
cron.schedule(SCHEDULE, () => runBackup("cron"), { timezone: "UTC" });
