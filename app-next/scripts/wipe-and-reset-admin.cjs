// One-shot production reset.
//
// DESTRUCTIVE. Wipes every table except SiteSetting, then creates a single
// admin PortalUser. Also clears the uploads directory on disk.
//
// Intended to be run ONCE from the Render Shell on launch day via:
//   node scripts/wipe-and-reset-admin.cjs
//
// Admin credentials are read from env vars so this file never carries them:
//   WIPE_ADMIN_EMAIL     — required
//   WIPE_ADMIN_PASSWORD  — required
//   WIPE_ADMIN_NAME      — optional (defaults to "WUCO Admin")
//
// Expects a backup to already have been taken; refuses to run without
//   WIPE_CONFIRM=yes-wipe-it
// as a second guard against accidental execution.

const { PrismaClient } = require("@prisma/client");
const { pbkdf2Sync, randomBytes } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const prisma = new PrismaClient();

const ITERATIONS = 100_000;

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = pbkdf2Sync(password, Buffer.from(salt, "hex"), ITERATIONS, 32, "sha256").toString("hex");
  return { salt, hash };
}

async function main() {
  if (process.env.WIPE_CONFIRM !== "yes-wipe-it") {
    console.error("Refusing to run: set WIPE_CONFIRM=yes-wipe-it to proceed.");
    process.exit(1);
  }

  // NextAuth lowercases submitted emails before lookup, so the stored
  // email must also be lowercase or every login attempt fails to match.
  const email = (process.env.WIPE_ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.WIPE_ADMIN_PASSWORD;
  const name = process.env.WIPE_ADMIN_NAME || "WUCO Admin";
  if (!email || !password) {
    console.error("WIPE_ADMIN_EMAIL and WIPE_ADMIN_PASSWORD are required.");
    process.exit(1);
  }

  // Order matters: children before parents so FKs don't complain.
  // (schema uses onDelete: Cascade in most places, but explicit is safer.)
  const tablesInDeletionOrder = [
    "supportTicketMessage",
    "supportTicket",
    "rankingShareToken",
    "rankingAccessRequest",
    "verificationRequest",
    "accountDeletionRequest",
    "newsPost",
    "fightHistory",
    "notification",
    "outboundMail",
    "ranking",
    "boutResult",
    "bout",
    "eventRegistration",
    "event",
    "promotion",
    "gymEnquiryFollowup",
    "gymOnboardingToken",
    "gymEnquiry",
    "clubFighterInvite",
    "gymJoinRequest",
    "classBooking",
    "gymClass",
    "gymProduct",
    "coach",
    "gymClosureRequest",
    "clubPhoto",
    "gym",
    "applicationAudit",
    "fighterPassport",
    "fighterProfile",
    "athleteDiscipline",
    "fighterPhoto",
    "athlete",
    "passwordReset",
    "session",
    "portalUser",
  ];

  console.log("[wipe] starting destructive reset…");
  for (const t of tablesInDeletionOrder) {
    if (typeof prisma[t]?.deleteMany !== "function") {
      console.warn(`[wipe] skip ${t} — not a Prisma model on this client`);
      continue;
    }
    const r = await prisma[t].deleteMany({});
    console.log(`[wipe]   ${t}: ${r.count} deleted`);
  }

  // Keep SiteSetting rows untouched — feature flags, gallery/news toggles.
  const settingsCount = await prisma.siteSetting.count();
  console.log(`[wipe] kept ${settingsCount} SiteSetting rows`);

  // Create the one admin user.
  const { salt, hash } = hashPassword(password);
  const admin = await prisma.portalUser.create({
    data: { email, name, role: "admin", salt, passwordHash: hash },
  });
  console.log(`[wipe] created admin: ${admin.email} (id=${admin.id})`);

  // Wipe uploads directory on disk.
  const uploadsDir = process.env.UPLOADS_DIR;
  if (uploadsDir && fs.existsSync(uploadsDir)) {
    console.log(`[wipe] clearing uploads dir: ${uploadsDir}`);
    for (const entry of fs.readdirSync(uploadsDir)) {
      const p = path.join(uploadsDir, entry);
      fs.rmSync(p, { recursive: true, force: true });
      console.log(`[wipe]   removed ${p}`);
    }
  } else {
    console.log(`[wipe] no UPLOADS_DIR set or dir missing — skipping file cleanup`);
  }

  console.log("[wipe] done.");
}

main()
  .catch((e) => {
    console.error("[wipe] failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
