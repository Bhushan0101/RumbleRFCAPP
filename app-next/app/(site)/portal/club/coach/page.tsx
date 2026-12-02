import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { ClubTabsBar } from "@/components/site/club-tabs-bar";
import { ClubCoachForm } from "@/components/forms/club-coach-form";
import { requireClubSession } from "../_lib";

export const metadata = { title: "Club · Coach Profile" };

export default async function ClubCoachPage() {
  const session = await requireClubSession();

  const gym = await prisma.gym.findFirst({
    where: { ownerId: Number(session.user.id) },
  });
  if (!gym) redirect("/portal/club");

  return (
    <>
      <PageHeader eyebrow="Club portal" title="Coach Profile">
        Edit the head coach information displayed on your public page.
      </PageHeader>
      <Container className="py-10 space-y-6">
        <ClubTabsBar />

        <section className="bg-surface border border-border rounded-xl p-5">
          <ClubCoachForm
            initialValues={{
              coachName: gym.coachName ?? "",
              coachRank: gym.coachRank ?? "",
              coachYearsTraining: gym.coachYearsTraining ?? null,
              coachStyle: gym.coachStyle ?? "",
              coachLastGradeYear: gym.coachLastGradeYear ?? null,
              coachPhone: gym.coachPhone ?? "",
              coachEmail: gym.coachEmail ?? "",
              coachQualifications: gym.coachQualifications ?? "",
              coachYearsCoaching: gym.coachYearsCoaching ?? null,
              coachCertifications: gym.coachCertifications ?? "",
              coachFirstAidExpiry: gym.coachFirstAidExpiry ?? "",
              coachSafeguarding: gym.coachSafeguarding ?? "",
              coachGardaVetting: gym.coachGardaVetting ?? "",
              coachPhotoUrl: gym.coachPhotoUrl ?? null,
            }}
          />
        </section>
      </Container>
    </>
  );
}
