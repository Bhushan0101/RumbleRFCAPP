import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ReviewForm } from "@/components/forms/review-form";
import { DeleteFighterButton } from "@/components/forms/delete-fighter-button";
import { FighterEditModal } from "@/components/forms/fighter-edit-modal";
import { martialArtName, classDisplayName, martialArtRequiresClass } from "@/lib/martial-arts";
import { divisionDisplayName, genderName } from "@/lib/divisions";

export const metadata = { title: "Admin · Fighters" };

export default async function AdminFightersPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; q?: string }>;
}) {
  const session = await auth();
  if (session?.user?.role !== "admin") redirect("/portal/sign-in");
  const { filter, q } = await searchParams;
  const term = (q ?? "").trim();

  const statusWhere =
    filter && filter !== "all"
      ? { approvalStatus: filter }
      : {};

  // Build a where that combines status filter + free-text search over the
  // most useful fields: fighter name, email, fighter number, gym name.
  const searchWhere = term
    ? {
        OR: [
          { athlete: { name: { contains: term } } },
          { athlete: { nickname: { contains: term } } },
          { athlete: { passport: { fighterNo: { contains: term } } } },
          { user: { email: { contains: term } } },
          { user: { name: { contains: term } } },
          { gym: { name: { contains: term } } },
        ],
      }
    : {};

  const where = { ...statusWhere, ...searchWhere };

  const applications = await prisma.fighterProfile.findMany({
    where,
    include: {
      athlete: {
        include: {
          passport: true,
          disciplines: true,
          audits: { orderBy: { createdAt: "asc" } },
        },
      },
      user: true,
      gym: true,
      coach: true,
    },
    orderBy: [{ approvalStatus: "asc" }, { athlete: { name: "asc" } }],
  });

  // Dropdown options for the fighter editor, including pending applications.
  const [allGyms, allCoaches] = await Promise.all([
    prisma.gym.findMany({
      where: { status: "active" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.coach.findMany({
      select: { id: true, name: true, gymId: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const counts = await prisma.fighterProfile.groupBy({
    by: ["approvalStatus"],
    _count: true,
  });
  const countBy = Object.fromEntries(
    counts.map((c) => [c.approvalStatus, c._count]),
  ) as Record<string, number>;
  const totalAll = Object.values(countBy).reduce((a, b) => a + b, 0);

  const qQuery = term ? `&q=${encodeURIComponent(term)}` : "";

  return (
    <>
      <PageHeader eyebrow="Administrator" title="Fighter management">
        Review new applications, update records and keep the national registry
        accurate.
      </PageHeader>
      <Container className="py-10">
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/portal"
            className="text-xs text-gold font-display tracking-wider"
          >
            ← Back to dashboard
          </Link>
        </div>

        {/* Search bar — GET form, preserves active filter via a hidden input. */}
        <form
          method="get"
          className="mb-4 flex flex-col sm:flex-row gap-2"
          role="search"
        >
          {filter && <input type="hidden" name="filter" value={filter} />}
          <input
            name="q"
            type="search"
            defaultValue={term}
            placeholder="Search by name, email, fighter number or gym…"
            aria-label="Search fighters"
            className="flex-1 px-4 py-2.5 bg-bg border border-border text-white text-sm rounded-lg focus:border-gold outline-none"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="bg-gold text-bg px-5 py-2.5 font-display font-bold text-xs tracking-wider uppercase rounded-full hover:bg-gold-hi"
            >
              Search
            </button>
            {term && (
              <Link
                href={`/portal/admin/fighters${filter ? `?filter=${filter}` : ""}`}
                className="inline-flex items-center border border-border text-white px-4 py-2.5 font-display font-bold text-xs tracking-wider uppercase rounded-full hover:border-gold"
              >
                Clear
              </Link>
            )}
          </div>
        </form>

        <nav className="flex flex-wrap gap-2 mb-6">
          {[
            ["", "All", totalAll],
            ["pending_approval", "Pending", countBy.pending_approval ?? 0],
            ["approved", "Approved", countBy.approved ?? 0],
            ["rejected", "Declined", countBy.rejected ?? 0],
            ["suspended", "Suspended", countBy.suspended ?? 0],
          ].map(([val, lbl, n]) => {
            const active = (filter ?? "") === String(val);
            const base = val ? `?filter=${val}${qQuery}` : term ? `?q=${encodeURIComponent(term)}` : "";
            return (
              <Link
                key={String(lbl)}
                href={`/portal/admin/fighters${base}`}
                className={`px-4 py-2 text-xs font-display tracking-wider border ${
                  active
                    ? "bg-gold text-bg border-gold"
                    : "bg-transparent text-white border-border hover:border-gold"
                }`}
              >
                {lbl} ({n})
              </Link>
            );
          })}
        </nav>

        {applications.length === 0 ? (
          <EmptyState
            title={
              term
                ? `No applications match “${term}”${filter ? ` in this view` : ""}.`
                : "No applications in this view."
            }
          />
        ) : (
          <div className="space-y-5">
            {applications.map((a) => (
              <article
                key={a.athleteId}
                className="bg-surface border border-border p-5"
              >
                <header className="flex flex-wrap items-start justify-between gap-3 mb-4">
                  <div>
                    <h3 className="font-display text-2xl text-white tracking-wider">
                      {a.athlete.name}
                      {a.athlete.passport?.fighterNo && (
                        <span className="ml-3 text-xs text-gold font-display tracking-wider">
                          {a.athlete.passport.fighterNo}
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-muted mt-1">
                      {a.user?.email ?? "Guest application"} ·{" "}
                      {genderName(a.athlete.gender) || "—"} ·{" "}
                      {martialArtName(a.athlete.martialArt) || "—"} ·{" "}
                      {martialArtRequiresClass(a.athlete.martialArt)
                        ? (classDisplayName(a.athlete.martialArt, a.athlete.classCode) || "No class")
                        : "—"} ·{" "}
                      {divisionDisplayName(a.athlete.gender, a.athlete.division) || "—"} ·{" "}
                      <span className="text-white font-display">
                        {a.athlete.wins}–{a.athlete.losses}–{a.athlete.draws}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusBadge status={a.approvalStatus} />
                    <FighterEditModal
                        fighter={{
                          athleteId: a.athleteId,
                          athlete: {
                            name: a.athlete.name,
                            nickname: a.athlete.nickname,
                            dateOfBirth: a.athlete.dateOfBirth,
                            country: a.athlete.country,
                            portraitUrl: a.athlete.portraitUrl,
                            gender: a.athlete.gender,
                            division: a.athlete.division,
                            customWeight: a.athlete.customWeight,
                            biography: a.athlete.biography,
                            instagramHandle: a.athlete.instagramHandle,
                            facebookUrl: a.athlete.facebookUrl,
                            tiktokHandle: a.athlete.tiktokHandle,
                            declaredWins: a.athlete.declaredWins,
                            declaredLosses: a.athlete.declaredLosses,
                            declaredDraws: a.athlete.declaredDraws,
                            disciplines: a.athlete.disciplines.map((d) => ({
                              martialArt: d.martialArt,
                              classCode: d.classCode,
                              wins: d.wins,
                              losses: d.losses,
                              draws: d.draws,
                              proWins: d.proWins,
                              proLosses: d.proLosses,
                              proDraws: d.proDraws,
                              isPrimary: d.isPrimary,
                            })),
                          },
                          approvalStatus: a.approvalStatus,
                          reviewNote: a.reviewNote,
                          gymId: a.gymId,
                          coachId: a.coachId,
                          hasInjuries: a.hasInjuries,
                          injuriesDetails: a.injuriesDetails,
                        }}
                        clubs={allGyms}
                        coaches={allCoaches}
                        showApprovalControls={a.approvalStatus === "approved"}
                      />
                  </div>
                </header>

                {a.reviewNote && !/^Gym:\s.*(·\s*Coach:|$)/.test(a.reviewNote) && (
                  <p className="text-xs text-muted border-l-2 border-gold pl-3 mb-4">
                    Admin note: {a.reviewNote}
                  </p>
                )}

                <ApplicationDetails app={a} />

                {a.approvalStatus === "approved" ? (
                  /* Approved: no review form, only the delete safety-valve. Full
                     edit lives in the modal opened from the header button. */
                  <div className="mt-4 pt-4 border-t border-border">
                    <DeleteFighterButton
                      athleteId={a.athleteId}
                      fighterName={a.athlete.name}
                    />
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {/* Decision form */}
                    <div>
                      <h4 className="font-display text-xs tracking-wider text-gold uppercase mb-3">
                        Review decision
                      </h4>
                      <ReviewForm
                        athleteId={a.athleteId}
                        currentStatus={a.approvalStatus}
                      />
                      <div className="mt-4 pt-4 border-t border-border">
                        <DeleteFighterButton
                          athleteId={a.athleteId}
                          fighterName={a.athlete.name}
                        />
                      </div>
                    </div>
                    <div className="bg-bg border border-dashed border-border rounded-lg p-4 text-xs text-muted">
                      Use <span className="text-gold font-display">Edit fighter →</span> above to
                      correct this application before approving it. Saving keeps
                      the current pending status unless you change it in the editor.
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </Container>
    </>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending_approval: "bg-gold text-bg",
    approved: "bg-emerald text-white",
    rejected: "bg-red-500 text-white",
    suspended: "bg-orange-500 text-white",
  };
  return (
    <span
      className={`inline-block px-2 py-1 text-[10px] tracking-wider font-display ${colors[status] ?? "bg-border text-white"}`}
    >
      {status.replace("_", " ").toUpperCase()}
    </span>
  );
}

type AppWithExtras = {
  athlete: {
    disciplines: {
      martialArt: string;
      classCode: string | null;
      wins: number;
      losses: number;
      draws: number;
      isPrimary: number;
    }[];
    audits: { action: string; note: string; createdAt: Date }[];
    country: string | null;
    dateOfBirth: string;
    gender: string | null;
  };
  gym: { name: string } | null;
  coach: { name: string } | null;
  reviewNote: string;
};

function ApplicationDetails({ app }: { app: AppWithExtras }) {
  const submittedAudit = app.athlete.audits.find((a) => a.action === "submitted");
  // Pull the record_note the applicant entered at signup — the submission audit note
  // carries "Declared records → … <trailing record_note>".
  const recordNote = (() => {
    if (!submittedAudit) return "";
    // Everything after the last period before the final free-text block isn't reliable;
    // the register action appends the note with a trailing space, so just surface
    // whatever comes after the first "→ " and the "; " joined record list.
    const n = submittedAudit.note;
    const idx = n.indexOf(". ");
    if (idx === -1) return "";
    const tail = n.slice(idx + 2).trim();
    return tail;
  })();

  // Gym and coach names captured at registration live in `FighterProfile.reviewNote`
  // when the application is still pending. After approval the admin's review note
  // overwrites that string, so we also look at the immutable "submitted"
  // ApplicationAudit note, which preserves "Gym: …. Coach: ….".
  const signupSources = [app.reviewNote, submittedAudit?.note ?? ""];
  const typedGym = (() => {
    for (const src of signupSources) {
      const m = src.match(/Gym:\s*([^·.]+?)(?:\s*·|\.|$)/);
      if (m) return m[1].trim();
    }
    return "";
  })();
  const typedCoach = (() => {
    for (const src of signupSources) {
      const m = src.match(/Coach:\s*([^·.]+?)(?:\s*·|\.|$)/);
      if (m) return m[1].trim();
    }
    return "";
  })();
  const gymDisplay = app.gym?.name ?? typedGym;
  const coachDisplay = app.coach?.name ?? typedCoach;
  // Only keep genuine free-text applicant notes — strip the gym/coach lines the
  // submission audit auto-prepends so we don't double up.
  const cleanApplicantNotes = recordNote
    .replace(/Gym:\s*[^.]+\.\s*/g, "")
    .replace(/Coach:\s*[^.]+\.\s*/g, "")
    .trim();

  return (
    <div className="bg-bg/60 border border-border rounded-lg p-4 mb-4 space-y-3">
      <h4 className="font-display text-xs tracking-wider text-gold uppercase">
        Application details
      </h4>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
        <div>
          <dt className="text-[10px] uppercase tracking-wider text-muted">Gym</dt>
          <dd className="text-white font-display">
            {gymDisplay || (
              <span className="text-muted italic">Not captured at signup</span>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-wider text-muted">Coach</dt>
          <dd className="text-white font-display">
            {coachDisplay || (
              <span className="text-muted italic">Not captured at signup</span>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-wider text-muted">Country</dt>
          <dd className="text-white">{app.athlete.country || "—"}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-wider text-muted">Date of birth</dt>
          <dd className="text-white">{app.athlete.dateOfBirth || "—"}</dd>
        </div>
      </dl>

      {app.athlete.disciplines.length > 0 && (
        <div>
          <p className="text-[10px] uppercase tracking-wider text-muted mb-1">
            Disciplines & declared record
          </p>
          <ul className="text-xs space-y-0.5">
            {[...app.athlete.disciplines]
              .sort((a, b) => b.isPrimary - a.isPrimary)
              .map((d) => (
                <li key={d.martialArt} className="flex flex-wrap items-center gap-2 text-white">
                  <span className="font-display tracking-wider uppercase">
                    {martialArtName(d.martialArt)}
                  </span>
                  {d.classCode && martialArtRequiresClass(d.martialArt) && (
                    <span className="text-gold">
                      · {classDisplayName(d.martialArt, d.classCode)}
                    </span>
                  )}
                  {d.isPrimary === 1 && (
                    <span className="bg-gold text-bg text-[9px] px-1.5 py-0.5 rounded-full">
                      PRIMARY
                    </span>
                  )}
                  <span className="ml-auto font-display">
                    {d.wins}-{d.losses}-{d.draws}
                  </span>
                </li>
              ))}
          </ul>
        </div>
      )}

      {cleanApplicantNotes && (
        <div>
          <p className="text-[10px] uppercase tracking-wider text-muted mb-1">
            Applicant notes
          </p>
          <p className="text-xs text-white/85 whitespace-pre-wrap">{cleanApplicantNotes}</p>
        </div>
      )}
    </div>
  );
}
