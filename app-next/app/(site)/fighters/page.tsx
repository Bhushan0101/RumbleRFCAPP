import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { FighterDirectory } from "@/components/site/fighter-directory";

export const metadata = {
  title: "Fighters",
  description: "The W.U.C.O Ireland fighter directory.",
};

export default async function FightersPage() {
  const session = await auth();
  // Club owners/coaches and W.U.C.O administrators need the full roster for
  // operational work. The public directory is deliberately a 15-fighter
  // preview; individual public fighter/passport URLs remain unchanged.
  const canSeeFullDirectory =
    session?.user?.role === "admin" ||
    session?.user?.role === "gym" ||
    session?.user?.role === "coach" ||
    session?.user?.role === "fighter";
  const fighters = await prisma.athlete.findMany({
    where: { profile: { approvalStatus: "approved" } },
    include: { passport: true },
    orderBy: { name: "asc" },
    ...(canSeeFullDirectory ? {} : { take: 15 }),
  });
  const approvedCount = canSeeFullDirectory
    ? fighters.length
    : await prisma.athlete.count({
        where: { profile: { approvalStatus: "approved" } },
      });

  return (
    <>
      <PageHeader eyebrow="The W.U.C.O roster" title="Fighters">
        Every athlete has a story. Browse approved W.U.C.O fighters and their
        martial arts experience.
      </PageHeader>
      <Container className="py-10">
        {fighters.length === 0 ? (
          <EmptyState
            title="No approved fighters yet."
            description="Once applications are approved they'll appear here."
          />
        ) : (
          <>
          <FighterDirectory
            fighters={fighters}
            showWeightClass={canSeeFullDirectory}
          />
          {!canSeeFullDirectory && approvedCount > fighters.length && (
            <section className="mt-8 border border-gold/50 bg-gold/5 rounded-2xl p-6 text-center">
              <h2 className="font-display text-xl tracking-wider text-white">
                Want to see all fighters?
              </h2>
              <p className="mt-2 text-sm text-muted max-w-xl mx-auto">
                Sign in to your W.U.C.O account, or register to become a W.U.C.O member.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link
                  href="/portal/sign-in"
                  className="bg-gold text-bg px-5 py-2.5 font-display font-bold text-xs tracking-wider uppercase rounded-full hover:bg-gold-hi"
                >
                  Member login
                </Link>
                <Link
                  href="/register"
                  className="border border-gold text-gold px-5 py-2.5 font-display font-bold text-xs tracking-wider uppercase rounded-full hover:bg-gold hover:text-bg"
                >
                  Become a W.U.C.O member
                </Link>
              </div>
            </section>
          )}
          </>
        )}
      </Container>
    </>
  );
}
