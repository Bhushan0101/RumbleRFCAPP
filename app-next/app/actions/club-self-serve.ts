"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendMail, MAIL_ADMIN, SITE_URL } from "@/lib/mail";

export type ClubSelfServeState = { ok: boolean; message: string };

async function getApprovedFighter(userId: number) {
  return prisma.fighterProfile.findFirst({
    where: {
      userId,
      approvalStatus: "approved",
    },
    include: {
      athlete: { select: { id: true, name: true, pendingGymName: true } },
      gym: { select: { id: true, name: true, ownerId: true } },
    },
  });
}

// --- Leave club: no approval needed. Walks straight out. -------------------
export async function leaveClub(
  _prev: ClubSelfServeState,
  _formData: FormData,
): Promise<ClubSelfServeState> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, message: "Sign in required." };
  const profile = await getApprovedFighter(Number(session.user.id));
  if (!profile) return { ok: false, message: "No approved fighter profile linked." };
  if (!profile.gymId) return { ok: true, message: "You aren't affiliated with a club." };

  const oldGym = profile.gym;

  await prisma.$transaction([
    prisma.fighterProfile.update({
      where: { athleteId: profile.athleteId },
      data: { gymId: null },
    }),
    // Any still-pending request for that same gym is now stale.
    prisma.gymJoinRequest.updateMany({
      where: {
        userId: Number(session.user.id),
        gymId: profile.gymId,
        status: { in: ["pending", "approved"] },
      },
      data: { status: "withdrawn", reviewedAt: new Date() },
    }),
    prisma.applicationAudit.create({
      data: {
        athleteId: profile.athleteId,
        actorId: Number(session.user.id),
        action: "left_club",
        note: `Left ${oldGym?.name ?? "club"} (self-serve)`,
      },
    }),
  ]);

  // Notify the old coach so their roster view is correct.
  if (oldGym?.ownerId) {
    await prisma.notification.create({
      data: {
        userId: oldGym.ownerId,
        kind: "club_member_left",
        title: `${profile.athlete.name} left ${oldGym.name}`,
        body: "They can request to re-join at any time.",
        link: "/portal/club",
      },
    });
  }

  revalidatePath("/portal/profile");
  revalidatePath("/portal");
  revalidatePath(`/fighters/${profile.athleteId}`);
  return { ok: true, message: `You've left ${oldGym?.name ?? "your club"}.` };
}

// --- Enter a free-text "not listed" club. Immediate; notifies WUCO admin. ---
const freeTextSchema = z.object({
  gym_name: z.string().min(1).max(200),
});

export async function setPendingGymName(
  _prev: ClubSelfServeState,
  formData: FormData,
): Promise<ClubSelfServeState> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, message: "Sign in required." };
  const parsed = freeTextSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, message: "Enter your gym's name." };
  }
  const profile = await getApprovedFighter(Number(session.user.id));
  if (!profile) return { ok: false, message: "No approved fighter profile linked." };

  const trimmed = parsed.data.gym_name.trim();
  // Guard against setting a free-text while still linked to a real WUCO gym.
  // Fighters should leave first — the UI enforces this; this is belt-and-braces.
  if (profile.gymId) {
    return {
      ok: false,
      message: "Leave your current club before entering a new gym name.",
    };
  }

  await prisma.$transaction([
    prisma.athlete.update({
      where: { id: profile.athleteId },
      data: { pendingGymName: trimmed },
    }),
    prisma.applicationAudit.create({
      data: {
        athleteId: profile.athleteId,
        actorId: Number(session.user.id),
        action: "set_pending_gym",
        note: `Entered free-text gym: ${trimmed}`,
      },
    }),
  ]);

  // Notify WUCO admin inbox so they can onboard the new club.
  await sendMail({
    to: MAIL_ADMIN,
    subject: `Fighter entered a non-listed gym: ${trimmed}`,
    body:
      `${profile.athlete.name} <${session.user.email}> entered a free-text gym name.\n\n` +
      `Gym: ${trimmed}\n\n` +
      `Consider reaching out to the club for onboarding. ` +
      `Admin dashboard: ${SITE_URL}/portal/admin/fighters`,
    category: "gym_join_request",
  });

  revalidatePath("/portal/profile");
  revalidatePath("/portal");
  revalidatePath(`/fighters/${profile.athleteId}`);
  return {
    ok: true,
    message: `Set your gym to "${trimmed}". A WUCO admin will follow up to onboard the club.`,
  };
}

// --- Fighter clears any free-text pending gym (e.g. to pick a listed one). -
export async function clearPendingGymName(
  _prev: ClubSelfServeState,
  _formData: FormData,
): Promise<ClubSelfServeState> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, message: "Sign in required." };
  const profile = await getApprovedFighter(Number(session.user.id));
  if (!profile) return { ok: false, message: "No approved fighter profile linked." };
  await prisma.athlete.update({
    where: { id: profile.athleteId },
    data: { pendingGymName: "" },
  });
  revalidatePath("/portal/profile");
  revalidatePath("/portal");
  revalidatePath(`/fighters/${profile.athleteId}`);
  return { ok: true, message: "Cleared." };
}
