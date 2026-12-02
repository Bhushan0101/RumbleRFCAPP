import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function requireClubSession() {
  const session = await auth();
  if (!session?.user) redirect("/portal/sign-in");
  if (
    session.user.role !== "gym" &&
    session.user.role !== "coach" &&
    session.user.role !== "admin"
  ) {
    redirect("/portal");
  }
  return session;
}

export async function loadOwnedGymLight(userId: number) {
  return prisma.gym.findFirst({
    where: { ownerId: userId },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      logoUrl: true,
      city: true,
      county: true,
    },
  });
}
