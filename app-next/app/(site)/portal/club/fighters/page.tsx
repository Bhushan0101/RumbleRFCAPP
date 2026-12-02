import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ClubTabsBar } from "@/components/site/club-tabs-bar";
import { reviewClubJoinRequest, cancelClubInvite } from "@/app/actions/club";
import {
  ClubInviteFighterForm,
  type FighterSearchOption,
} from "@/components/forms/club-invite-fighter-form";
import {
  ClubEventInterestForm,
  type ClubMemberOption,
  type ClubEventOption,
} from "@/components/forms/club-event-interest-form";
import { martialArtName, classDisplayName, martialArtRequiresClass } from "@/lib/martial-arts";
import { divisionDisplayName } from "@/lib/divisions";
import { requireClubSession } from "../_lib";

export const metadata = { title: "Club · Fighters" };

export default async function ClubFightersPage() {
  const session = await requireClubSession();

  const gym = await prisma.gym.findFirst({
    where: { ownerId: Number(session.user.id) },
    include: {
      fighters: {
        include: {
          athlete: {
            include: { passport: true, rankings: true, disciplines: true },
          },
          user: true,
        },
        orderBy: { athlete: { name: "asc" } },
      },
      joinReqs: { include: { user: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!gym) redirect("/portal/club");

  const pendingReqs = gym.joinReqs.filter((r) => r.status === "pending");
  const pastReqs = gym.joinReqs.filter((r) => r.status !== "pending");

  const [allFighters, pendingInvites, upcomingEvents] = await Promise.all([
    prisma.athlete.findMany({
      where: { profile: { approvalStatus: "approved" } },
      include: {
        profile: { include: { gym: { select: { name: true } } } },
        passport: true,
        disciplines: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.clubFighterInvite.findMany({
      where: { gymId: gym.id, status: "pending" },
      include: { athlete: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.event.findMany({
      where: { status: { not: "Past" } },
      select: { id: true, title: true, startsAt: true },
      orderBy: { startsAt: "asc" },
      take: 20,
    }),
  ]);

  const clubAthleteIds = gym.fighters
    .filter((f) => f.approvalStatus === "approved")
    .map((f) => f.athlete.id);
  const existingRegs =
    clubAthleteIds.length > 0 && upcomingEvents.length > 0
      ? await prisma.eventRegistration.findMany({
          where: {
            athleteId: { in: clubAthleteIds },
            eventId: { in: upcomingEvents.map((e) => e.id) },
            status: {
              in: ["interested", "pending_fighter", "offered", "accepted", "confirmed"],
            },
          },
          select: {
            eventId: true,
            athleteId: true,
            status: true,
            raisedByGymId: true,
          },
        })
      : [];
  const existingRegMap: Record<string, { status: string; viaClub: boolean }> = {};
  for (const r of existingRegs) {
    existingRegMap[`${r.eventId}:${r.athleteId}`] = {
      status: r.status,
      viaClub: r.raisedByGymId === gym.id,
    };
  }

  const inviteCandidates: FighterSearchOption[] = allFighters
    .filter((a) => a.profile?.gymId !== gym.id)
    .map((a) => {
      const primary = a.disciplines.find((d) => d.isPrimary === 1) ?? a.disciplines[0];
      return {
        id: a.id,
        name: a.name,
        fighterNo: a.passport?.fighterNo ?? null,
        division: a.division ?? "",
        martialArt: primary?.martialArt ?? a.martialArt ?? "",
        gymName: a.profile?.gym?.name ?? null,
      };
    });

  const members: ClubMemberOption[] = gym.fighters
    .filter((f) => f.approvalStatus === "approved")
    .map((f) => ({ id: f.athlete.id, name: f.athlete.name }));
  const events: ClubEventOption[] = upcomingEvents.map((e) => ({
    id: e.id,
    title: e.title,
    startsAt: e.startsAt ?? null,
  }));

  const rankedRows: {
    athleteId: number;
    name: string;
    fighterNo: string | null;
    position: number;
    division: string;
    record: string;
  }[] = [];
  for (const f of gym.fighters) {
    for (const r of f.athlete.rankings) {
      rankedRows.push({
        athleteId: f.athlete.id,
        name: f.athlete.name,
        fighterNo: f.athlete.passport?.fighterNo ?? null,
        position: r.position,
        division: r.division,
        record: `${f.athlete.wins}-${f.athlete.losses}-${f.athlete.draws}`,
      });
    }
  }
  rankedRows.sort((a, b) => {
    if (a.division !== b.division) return a.division.localeCompare(b.division);
    return a.position - b.position;
  });

  return (
    <>
      <PageHeader eyebrow="Club portal" title="Fighters">
        Roster, join requests, invites and event interest.
      </PageHeader>
      <Container className="py-10 space-y-6">
        <ClubTabsBar />

        {/* --- Pending join requests --- */}
        <section className="bg-surface border border-gold/40 rounded-xl p-5">
          <header className="flex items-baseline justify-between gap-3 mb-3">
            <h2 className="font-display text-lg text-white tracking-wider">
              Pending join requests
            </h2>
            <span className="text-xs text-muted">
              {pendingReqs.length === 0
                ? "No one waiting"
                : `${pendingReqs.length} awaiting review`}
            </span>
          </header>
          {pendingReqs.length === 0 ? (
            <p className="text-xs text-muted">
              You&apos;ll see fighter join requests here once they apply from
              your public club page.
            </p>
          ) : (
            <ul className="divide-y divide-border/60">
              {pendingReqs.map((r) => (
                <li key={r.id} className="py-3 flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm text-white tracking-wider">
                      {r.user.name}
                    </p>
                    <p className="text-xs text-muted">
                      {r.user.email} · {r.createdAt.toISOString().slice(0, 10)}
                    </p>
                    {r.reviewNote && (
                      <p className="text-xs text-white/80 mt-1 whitespace-pre-wrap">
                        “{r.reviewNote}”
                      </p>
                    )}
                  </div>
                  <form action={reviewClubJoinRequest} className="flex gap-2">
                    <input type="hidden" name="request_id" value={r.id} />
                    <input type="hidden" name="decision" value="approved" />
                    <button className="bg-emerald text-white px-3 py-1.5 text-xs font-display tracking-wider hover:bg-emerald-hi rounded">
                      APPROVE
                    </button>
                  </form>
                  <form action={reviewClubJoinRequest} className="flex gap-2">
                    <input type="hidden" name="request_id" value={r.id} />
                    <input type="hidden" name="decision" value="rejected" />
                    <button className="border border-red-500 text-red-200 px-3 py-1.5 text-xs font-display tracking-wider hover:bg-red-500 hover:text-white rounded">
                      DECLINE
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          {pastReqs.length > 0 && (
            <details className="mt-3">
              <summary className="cursor-pointer text-[11px] font-display tracking-wider text-muted uppercase">
                Past decisions ({pastReqs.length})
              </summary>
              <ul className="mt-2 space-y-1 text-xs">
                {pastReqs.map((r) => (
                  <li key={r.id} className="text-muted">
                    <span className="text-white/80">{r.user.name}</span> ·{" "}
                    <span
                      className={
                        r.status === "approved" ? "text-emerald-300" : "text-red-300"
                      }
                    >
                      {r.status}
                    </span>
                    {r.reviewedAt && (
                      <span> · {r.reviewedAt.toISOString().slice(0, 10)}</span>
                    )}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>

        {/* --- Invite a fighter --- */}
        <section className="bg-surface border border-gold/40 rounded-xl p-5">
          <header className="mb-3">
            <h2 className="font-display text-lg text-white tracking-wider">
              Invite a fighter
            </h2>
            <p className="text-xs text-muted mt-1">
              Search approved fighters and send an invite to affiliate with
              {" "}{gym.name}. They&apos;ll appear here once they accept.
            </p>
          </header>
          <ClubInviteFighterForm fighters={inviteCandidates} />
          {pendingInvites.length > 0 && (
            <div className="mt-4 border-t border-border pt-3">
              <p className="font-display text-[10px] tracking-wider text-gold uppercase mb-2">
                Pending invites ({pendingInvites.length})
              </p>
              <ul className="divide-y divide-border/60">
                {pendingInvites.map((i) => (
                  <li key={i.id} className="py-2 flex items-center gap-3 text-sm">
                    <span className="flex-1 text-white">
                      {i.athlete.name}
                      <span className="block text-[11px] text-muted">
                        sent {i.createdAt.toISOString().slice(0, 10)}
                      </span>
                    </span>
                    <form action={cancelClubInvite}>
                      <input type="hidden" name="invite_id" value={i.id} />
                      <button
                        type="submit"
                        className="text-[11px] text-red-400 hover:text-red-300 underline"
                      >
                        cancel
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* --- Raise event interest --- */}
        <section className="bg-surface border border-gold/40 rounded-xl p-5">
          <header className="mb-3">
            <h2 className="font-display text-lg text-white tracking-wider">
              Raise event interest
            </h2>
            <p className="text-xs text-muted mt-1">
              Flag one of your fighters for an upcoming event. The fighter
              must confirm before the W.U.C.O admin sees the interest.
            </p>
          </header>
          <ClubEventInterestForm
            members={members}
            events={events}
            existing={existingRegMap}
          />
        </section>

        {/* --- Fighters roster --- */}
        <section className="bg-surface border border-border rounded-xl p-5">
          <header className="flex items-baseline justify-between gap-3 mb-3">
            <h2 className="font-display text-lg text-white tracking-wider">
              Your fighters
            </h2>
            <span className="text-xs text-muted">
              {gym.fighters.length === 0
                ? "No fighters yet"
                : `${gym.fighters.length} registered`}
            </span>
          </header>
          {gym.fighters.length === 0 ? (
            <EmptyState
              title="No fighters registered yet"
              description="Fighters join by requesting from your public club page."
            />
          ) : (
            <ul className="divide-y divide-border/60">
              {gym.fighters.map((f) => {
                const a = f.athlete;
                return (
                  <li
                    key={a.id}
                    className="py-3 flex flex-wrap items-center gap-3 text-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-white tracking-wider">
                        {a.name}
                        {a.passport?.fighterNo && (
                          <span className="ml-2 text-gold text-xs">
                            {a.passport.fighterNo}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted">
                        {martialArtName(a.martialArt) || "—"}
                        {martialArtRequiresClass(a.martialArt) &&
                          ` · ${classDisplayName(a.martialArt, a.classCode) || "no class"}`}
                        {" · "}
                        {divisionDisplayName(a.gender, a.division) || "—"}
                        {" · "}
                        <span className="text-white">
                          {a.wins}-{a.losses}-{a.draws}
                        </span>
                      </p>
                    </div>
                    <span
                      className={`inline-block px-2 py-1 text-[10px] font-display tracking-wider rounded-full ${
                        f.approvalStatus === "approved"
                          ? "bg-emerald/20 text-emerald-200"
                          : "bg-gold/20 text-gold"
                      }`}
                    >
                      {f.approvalStatus.replace("_", " ").toUpperCase()}
                    </span>
                    {a.passport?.fighterNo && (
                      <Link
                        href={`/passport/${a.passport.fighterNo}`}
                        target="_blank"
                        className="text-[11px] text-gold hover:underline"
                      >
                        passport ↗
                      </Link>
                    )}
                    <Link
                      href={`/fighters/${a.id}`}
                      target="_blank"
                      className="text-[11px] text-gold hover:underline"
                    >
                      profile ↗
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* --- Rankings panel --- */}
        <section className="bg-surface border border-border rounded-xl p-5">
          <header className="flex items-baseline justify-between gap-3 mb-3">
            <h2 className="font-display text-lg text-white tracking-wider">
              Your fighters&apos; rankings
            </h2>
            <span className="text-xs text-muted">
              {rankedRows.length === 0
                ? "No rankings yet"
                : `${rankedRows.length} ranked entries`}
            </span>
          </header>
          {rankedRows.length === 0 ? (
            <p className="text-xs text-muted">
              Once a W.U.C.O admin assigns rankings to your fighters they
              appear here, grouped by division.
            </p>
          ) : (
            <ul className="space-y-4">
              {Array.from(new Set(rankedRows.map((r) => r.division))).map((div) => (
                <li key={div} className="border border-border rounded-lg p-3">
                  <p className="font-display text-xs tracking-wider text-gold uppercase mb-2">
                    {divisionDisplayName(null, div)}
                  </p>
                  <ol className="divide-y divide-border/60">
                    {rankedRows
                      .filter((r) => r.division === div)
                      .map((r) => (
                        <li
                          key={`${r.athleteId}:${r.division}`}
                          className="py-2 flex items-center gap-3 text-sm"
                        >
                          <span className="font-display text-xl text-gold w-8 text-center">
                            {r.position}
                          </span>
                          <span className="flex-1 text-white">
                            {r.name}
                            <span className="block text-xs text-muted">
                              {r.fighterNo ?? "—"} · {r.record}
                            </span>
                          </span>
                          <Link
                            href={`/fighters/${r.athleteId}`}
                            target="_blank"
                            className="text-[11px] text-gold hover:underline"
                          >
                            view ↗
                          </Link>
                        </li>
                      ))}
                  </ol>
                </li>
              ))}
            </ul>
          )}
        </section>
      </Container>
    </>
  );
}
