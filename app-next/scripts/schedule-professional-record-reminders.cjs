// Daily scheduler for one-off professional-record reminders.
const cron = require("node-cron");
const { spawn } = require("node:child_process");
const path = require("node:path");

const schedule = process.env.PRO_RECORD_REMINDER_CRON || "25 10 * * *";
const script = path.resolve(__dirname, "send-professional-record-reminders.cjs");

function run() {
  console.log(`[pro-record-reminders] triggering at ${new Date().toISOString()}`);
  const child = spawn("node", [script], { stdio: "inherit", env: process.env });
  child.on("error", (error) => console.error("[pro-record-reminders] spawn failed:", error));
}

if (!cron.validate(schedule)) {
  console.error(`[pro-record-reminders] invalid PRO_RECORD_REMINDER_CRON: ${schedule}`);
  process.exit(0);
}
console.log(`[pro-record-reminders] registered daily schedule "${schedule}" (Europe/Dublin)`);
cron.schedule(schedule, run, { timezone: "Europe/Dublin" });
