import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { classUsesSplitRecord, martialArtName } from "@/lib/martial-arts";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { ProfessionalRecordTicketForm } from "@/components/forms/professional-record-ticket-form";

export const metadata = { title: "Professional record update" };

export default async function ProfessionalRecordPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/portal/sign-in?next=/portal/professional-record");

  const profile = await prisma.fighterProfile.findUnique({
    where: { userId: Number(session.user.id) },
    include: { athlete: { include: { disciplines: true } } },
  });
  const eligible = (profile?.athlete.disciplines ?? []).filter(
    (discipline) =>
      classUsesSplitRecord(discipline.classCode) &&
      discipline.wins + discipline.losses + discipline.draws > 0 &&
      discipline.proWins + discipline.proLosses + discipline.proDraws === 0,
  );

  return (
    <>
      <PageHeader eyebrow="Member portal" title="Add your professional record">
        Submit your professional record for W.U.C.O review. It will appear on your profile and passport after approval.
      </PageHeader>
      <Container className="py-10 max-w-2xl">
        <Link href="/portal/profile" className="text-xs text-gold font-display tracking-wider inline-block mb-6">← Back to my profile</Link>
        {eligible.length > 0 ? (
          <ProfessionalRecordTicketForm disciplines={eligible.map((discipline) => ({
            martialArt: discipline.martialArt,
            martialArtName: martialArtName(discipline.martialArt),
            classCode: discipline.classCode ?? "",
            amateurRecord: `${discipline.wins}-${discipline.losses}-${discipline.draws}`,
          }))} />
        ) : (
          <div className="bg-surface border border-border rounded-xl p-6 text-sm text-muted">
            There is no professional-record request available for your account. This form is for C, B or A Class disciplines with an amateur record and no professional record yet.
          </div>
        )}
      </Container>
    </>
  );
}
