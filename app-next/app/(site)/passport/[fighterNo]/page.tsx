import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PassportCard } from "@/components/site/passport-card";
import { PassportExportBar } from "@/components/site/passport-export-bar";
import { classDisplayName, classUsesSplitRecord, martialArtRequiresClass } from "@/lib/martial-arts";
import { divisionDisplayName, genderName } from "@/lib/divisions";

type Params = Promise<{ fighterNo: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { fighterNo } = await params;
  return {
    title: `Fighter Passport · ${fighterNo}`,
    description: "W.U.C.O Ireland verified fighter passport.",
    openGraph: {
      title: `W.U.C.O Fighter Passport · ${fighterNo}`,
      description: "Verified fighter record.",
    },
  };
}

// Map the three DB approval states to the spec's public status labels.
function statusLabel(approval: string | undefined): string {
  switch (approval) {
    case "approved":         return "Active";
    case "pending_approval": return "Pending";
    case "rejected":         return "Suspended";
    case "suspended":        return "Suspended";
    default:                 return "Inactive";
  }
}

export default async function PassportPage({ params }: { params: Params }) {
  const { fighterNo } = await params;
  const no = fighterNo.toUpperCase();
  if (!/^[A-Z]{3}-[0-9]{3,8}$/.test(no)) notFound();

  const row = await prisma.fighterPassport.findUnique({
    where: { fighterNo: no },
    include: {
      athlete: {
        include: {
          profile: { include: { gym: true } },
          disciplines: true,
          rankings: true,
        },
      },
    },
  });
  if (!row) notFound();
  const approval = row.athlete.profile?.approvalStatus;
  // Only approved + suspended fighters have a public-visible passport.
  if (approval !== "approved" && approval !== "suspended") notFound();

  const primaryDiscipline =
    row.athlete.disciplines.find((discipline) => discipline.isPrimary === 1) ??
    row.athlete.disciplines[0];
  const primaryMartialArt = primaryDiscipline?.martialArt ?? row.athlete.martialArt;
  const primaryClassCode = primaryDiscipline?.classCode ?? row.athlete.classCode;
  const hasSplitRecord = classUsesSplitRecord(primaryClassCode);

  // The division carried on the Athlete row is the fighter's primary division.
  // A matching Ranking row is the official allotted position (if set).
  const primaryRanking = row.athlete.rankings.find(
    (r) => r.division === row.athlete.division,
  );

  const data = {
    fighterNo: row.fighterNo,
    name: row.athlete.name,
    division:
      divisionDisplayName(row.athlete.gender, row.athlete.division) ||
      row.athlete.division,
    gender: genderName(row.athlete.gender),
    classCode: martialArtRequiresClass(primaryMartialArt)
      ? classDisplayName(primaryMartialArt, primaryClassCode) || primaryClassCode
      : null,
    martialArt: primaryMartialArt,
    amateurRecord: `${row.athlete.wins}-${row.athlete.losses}-${row.athlete.draws}`,
    proRecord: hasSplitRecord
      ? `${primaryDiscipline?.proWins ?? 0}-${primaryDiscipline?.proLosses ?? 0}-${primaryDiscipline?.proDraws ?? 0}`
      : null,
    status: statusLabel(approval),
    nationality: row.athlete.country || "Ireland",
    club:
      row.athlete.profile?.gym?.name ||
      row.athlete.pendingGymName ||
      "Independent",
    portraitUrl: row.athlete.portraitUrl ?? null,
    ranking: primaryRanking?.position ?? null,
  };

  return (
    <section className="min-h-screen bg-bg py-10 lg:py-16 passport-page">
      <div className="max-w-5xl mx-auto px-4">
        <div className="flex justify-between items-center mb-6 text-[11px] tracking-wider font-display no-print">
          <Link href="/" className="text-gold border-b border-gold pb-1">
            ← W.U.C.O WEBSITE
          </Link>
          <span className="text-gold">DIGITAL FIGHTER PASSPORT</span>
        </div>
        <div className="no-print">
          <PassportExportBar fighterNo={row.fighterNo} name={row.athlete.name} />
        </div>
        <PassportCard data={data} />
      </div>
      <style>{`
        @media print {
          body { background: #06261D !important; }
          .no-print { display: none !important; }
          .passport-page { padding: 0 !important; min-height: 0 !important; }
        }
      `}</style>
    </section>
  );
}
