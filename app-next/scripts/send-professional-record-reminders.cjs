// Send one professional-record reminder to each eligible C/B/A fighter.
// This script is invoked by schedule-professional-record-reminders.cjs.

const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const ZEPTO_URL = process.env.WUCO_EMAIL_API_URL || "https://api.zeptomail.eu/v1.1/email";
const ZEPTO_KEY = process.env.WUCO_ZEPTOMAIL_API_KEY || "";
const FROM = process.env.WUCO_EMAIL_FROM || process.env.WUCO_MAIL_FROM || process.env.WUCO_MAIL_INFO || "info@wucoireland.ie";
const FROM_NAME = process.env.WUCO_EMAIL_FROM_NAME || "WUCO Ireland";

async function deliver(to, subject, body) {
  if (!ZEPTO_KEY) throw new Error("WUCO_ZEPTOMAIL_API_KEY is not configured");
  const authorization = ZEPTO_KEY.startsWith("Zoho-enczapikey") ? ZEPTO_KEY : `Zoho-enczapikey ${ZEPTO_KEY}`;
  const response = await fetch(ZEPTO_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: authorization },
    body: JSON.stringify({
      from: { address: FROM, name: FROM_NAME },
      to: [{ email_address: { address: to } }],
      subject,
      textbody: body,
    }),
  });
  if (!response.ok) throw new Error(`ZeptoMail ${response.status}: ${(await response.text()).slice(0, 500)}`);
}

async function main() {
  if (!ZEPTO_KEY) {
    console.log("[pro-record-reminders] ZeptoMail not configured — skipping");
    return;
  }
  const candidates = await prisma.athleteDiscipline.findMany({
    where: {
      classCode: { in: ["C", "B", "A"] },
      proWins: 0,
      proLosses: 0,
      proDraws: 0,
      proRecordReminderSentAt: null,
    },
    include: { athlete: { include: { profile: { include: { user: true } } } } },
  });
  let sent = 0;
  for (const discipline of candidates) {
    const profile = discipline.athlete.profile;
    const user = profile?.user;
    const amateurTotal = discipline.wins + discipline.losses + discipline.draws;
    if (profile?.approvalStatus !== "approved" || !user || amateurTotal === 0) continue;

    const link = `${SITE_URL}/portal/professional-record`;
    const subject = "W.U.C.O: add your professional fight record";
    const body = [
      `Hi ${user.name},`,
      "",
      `Our records show an amateur ${discipline.martialArt} record of ${discipline.wins}-${discipline.losses}-${discipline.draws} for your ${discipline.classCode} Class registration, but no professional record yet.`,
      "",
      "If you have a professional record, sign in and submit it for W.U.C.O review:",
      link,
      "",
      "We will review the request before it appears on your public profile and digital passport.",
      "",
      "— W.U.C.O Ireland",
    ].join("\n");
    try {
      await deliver(user.email, subject, body);
      await prisma.$transaction([
        prisma.outboundMail.create({
          data: { toAddress: user.email, subject, body, category: "professional_record_reminder" },
        }),
        prisma.athleteDiscipline.update({
          where: { id: discipline.id },
          data: { proRecordReminderSentAt: new Date() },
        }),
      ]);
      sent += 1;
      console.log(`[pro-record-reminders] sent to discipline #${discipline.id}`);
    } catch (error) {
      console.error(`[pro-record-reminders] failed for discipline #${discipline.id}:`, error);
    }
  }
  console.log(`[pro-record-reminders] completed; ${sent} reminder(s) sent`);
}

main()
  .catch((error) => {
    console.error("[pro-record-reminders] fatal:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
