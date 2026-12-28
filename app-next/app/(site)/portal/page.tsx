import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { signOutAction } from "@/app/actions/auth";
import { martialArtName, classDisplayName, martialArtRequiresClass } from "@/lib/martial-arts";
import { divisionDisplayName, divisionShortLabel } from "@/lib/divisions";
import { completenessScore, completenessSteps } from "@/lib/completeness";
import {
  Users,
  UserPlus,
  Clock,
  Building2,
  Calendar,
  Trophy,
  Mail,
  TicketCheck,
  Ticket,
  ShieldCheck,
  UserX,
  Newspaper,
  ClipboardList,
  Dumbbell,
  Edit3,
  Inbox,
  Swords,
} from "lucide-react";
import { withdrawFromBout } from "@/app/actions/event-flow";

export const metadata = { title: "Member portal" };

export default async function PortalPage() {
  const session = await auth();
  if (!session?.user) redirect("/portal/sign-in");

  if (session.user.role === "admin") return <AdminDashboard name={session.user.name ?? "Admin"} />;
  if (session.user.role === "ranking_admin") redirect("/portal/ranking");
  if (session.user.role === "gym" || session.user.role === "coach") redirect("/portal/club");

  // Fighters must be approved to see the dashboard. Pending / rejected /
  // no-profile users land on the status page.
  const profile = await prisma.fighterProfile.findFirst({
    where: { userId: Number(session.user.id) },
    select: { approvalStatus: true },
  });
  if (profile?.approvalStatus !== "approved") redirect("/portal/pending");

  return <FighterDashboard userId={session.user.id!} name={session.user.name ?? "Member"} />;
}

// --- Admin -----------------------------------------------------------------
async function AdminDashboard({ name }: { name: string }) {
  const [
    approved,
    pending,
    rejected,
    gyms,
    upcoming,
    past,
    bookings,
    newEnquiries,
    unreadMail,
    openTickets,
    pendingVerifications,
    pendingDeletions,
    pendingRankingRequests,
    topFighters,
    recentAudit,
    recentBookings,
  ] = await Promise.all([
    prisma.fighterProfile.count({ where: { approvalStatus: "approved" } }),
    prisma.fighterProfile.count({ where: { approvalStatus: "pending_approval" } }),
    prisma.fighterProfile.count({ where: { approvalStatus: "rejected" } }),
    prisma.gym.count({ where: { status: "active" } }),
    prisma.event.count({ where: { status: "Upcoming" } }),
    prisma.event.count({ where: { status: "Past" } }),
    prisma.classBooking.count(),
    prisma.gymEnquiry.count({ where: { status: "new" } }),
    prisma.outboundMail.count({ where: { readAt: null } }),
    prisma.supportTicket.count({ where: { status: { in: ["open", "processing", "pending_close"] } } }),
    prisma.verificationRequest.count({ where: { status: "pending" } }),
    prisma.accountDeletionRequest.count({ where: { status: "pending" } }),
    prisma.rankingAccessRequest.count({ where: { status: "pending" } }),
    prisma.athlete.findMany({
      where: { profile: { approvalStatus: "approved" } },
      orderBy: { wins: "desc" },
      take: 5,
      include: { passport: true },
    }),
    prisma.applicationAudit.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { athlete: true, actor: true },
    }),
    prisma.classBooking.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { class: { include: { gym: true } } },
    }),
  ]);

  return (
    <>
      <PageHeader eyebrow="Administrator workspace" title={`Welcome, ${name}`}>
        A single view of fighters, events, clubs and activity across W.U.C.O
        Ireland.
      </PageHeader>
      <Container className="py-10 space-y-10">
        {/* === Top-line KPIs ============================================ */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <Kpi
            icon={<Users className="size-5" />}
            value={approved}
            label="Approved fighters"
            href="/portal/admin/fighters"
          />
          <Kpi
            icon={<Clock className="size-5" />}
            value={pending}
            label="Pending approvals"
            href="/portal/admin/fighters"
            accent={pending > 0 ? "gold" : undefined}
          />
          <Kpi
            icon={<Building2 className="size-5" />}
            value={gyms}
            label="Active clubs"
            href="/portal/admin/gyms"
          />
          <Kpi
            icon={<Ticket className="size-5" />}
            value={openTickets}
            label="Open tickets"
            href="/portal/admin/tickets"
            accent={openTickets > 0 ? "gold" : undefined}
          />
          <Kpi
            icon={<Calendar className="size-5" />}
            value={upcoming}
            label="Upcoming events"
            href="/portal/admin/events"
          />
          <Kpi
            icon={<Mail className="size-5" />}
            value={unreadMail}
            label="Inbox"
            href="/portal/admin/inbox"
          />
        </div>

        {/* === Fighter approval progress bar ============================ */}
        <section className="bg-surface border border-border p-6">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-display text-xl text-white tracking-wider">
              Fighter approval progress
            </h2>
            <Link
              href="/portal/admin/fighters"
              className="text-xs font-display tracking-wider text-gold"
            >
              GO TO QUEUE →
            </Link>
          </div>
          <StatusBreakdown approved={approved} pending={pending} rejected={rejected} />
        </section>

        {/* ========================================================== */}
        {/* ===            GYM MANAGEMENT                           === */}
        {/* ========================================================== */}
        <SectionHeading
          title="Gym Management"
          subtitle="New enquiries, active clubs, and class-booking activity."
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <QuickTile
            href="/portal/admin/gyms"
            title="New enquiries"
            desc="Review and send onboarding links."
            count={newEnquiries}
            icon={<UserPlus className="size-5" />}
            accent={newEnquiries > 0 ? "gold" : undefined}
          />
          <QuickTile
            href="/portal/admin/clubs"
            title="Manage clubs"
            desc="Edit club pages, timetables, pricing."
            count={gyms}
            icon={<Edit3 className="size-5" />}
          />
          <QuickTile
            href="/portal/admin/bookings"
            title="Class bookings"
            desc="Who booked, which class, payment status."
            count={bookings}
            icon={<Dumbbell className="size-5" />}
          />
        </div>

        {/* Recent bookings (as before, lives naturally under Gym Mgmt) */}
        <section className="bg-surface border border-border">
          <header className="px-6 py-4 border-b border-border flex items-center justify-between">
            <h3 className="font-display text-base text-white tracking-wider">
              Recent class bookings
            </h3>
            <Link
              href="/portal/admin/bookings"
              className="text-xs font-display tracking-wider text-gold"
            >
              VIEW ALL →
            </Link>
          </header>
          {recentBookings.length === 0 ? (
            <p className="px-6 py-5 text-sm text-muted">
              No bookings yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[640px]">
                <thead className="text-left text-[10px] text-gold font-display tracking-wider bg-surface-3">
                  <tr>
                    <th className="px-6 py-3">When</th>
                  <th className="px-6 py-3">Class</th>
                  <th className="px-6 py-3">Gym</th>
                  <th className="px-6 py-3">Attendee</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="text-muted">
                {recentBookings.map((b) => (
                  <tr key={b.id} className="border-t border-border">
                    <td className="px-6 py-3 text-xs">
                      {b.createdAt.toISOString().slice(0, 10)}
                    </td>
                    <td className="px-6 py-3 text-white">{b.class.title}</td>
                    <td className="px-6 py-3">{b.class.gym.name}</td>
                    <td className="px-6 py-3">{b.guestName || "Member"}</td>
                    <td className="px-6 py-3">
                      <span
                        className={`inline-block text-[9px] font-display tracking-wider px-1.5 py-0.5 ${
                          b.status === "paid"
                            ? "bg-emerald text-white"
                            : "bg-gold text-bg"
                        }`}
                      >
                        {b.status.replace("_", " ").toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </section>

        {/* ========================================================== */}
        {/* ===           FIGHTER MANAGEMENT                        === */}
        {/* ========================================================== */}
        <SectionHeading
          title="Fighter Management"
          subtitle="Everything related to the fighter roster and rankings."
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <QuickTile
            href="/portal/admin/fighters"
            title="All fighters"
            desc="Roster, edit profiles, records."
            count={approved}
            icon={<Users className="size-5" />}
          />
          <QuickTile
            href="/portal/admin/fighters?filter=pending"
            title="Pending requests"
            desc="Approve or reject applications."
            count={pending}
            icon={<Clock className="size-5" />}
            accent={pending > 0 ? "gold" : undefined}
          />
          <QuickTile
            href="/portal/admin/rankings"
            title="Ranking management"
            desc="Publish rankings and handle share requests."
            count={pendingRankingRequests}
            icon={<Trophy className="size-5" />}
            accent={pendingRankingRequests > 0 ? "gold" : undefined}
          />
        </div>

        {/* Top fighters + recent audit stay as supporting panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <section className="bg-surface border border-border">
            <header className="px-6 py-4 border-b border-border flex items-center justify-between">
              <h3 className="font-display text-base text-white tracking-wider">
                Top 5 by wins
              </h3>
              <Link
                href="/portal/admin/fighters"
                className="text-xs font-display tracking-wider text-gold"
              >
                MANAGE →
              </Link>
            </header>
            <ol className="divide-y divide-border">
              {topFighters.map((a, i) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between gap-3 px-6 py-3"
                >
                  <span className="flex items-center gap-4 min-w-0">
                    <span className="font-display text-xl text-gold w-6 shrink-0">
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="text-white font-display tracking-wider block truncate">
                        {a.name}
                      </span>
                      <span className="text-xs text-muted block truncate">
                        {a.passport?.fighterNo} · {classDisplayName(a.martialArt, a.classCode) || martialArtName(a.martialArt) || "—"} · {divisionShortLabel(a.division) || "—"}
                      </span>
                    </span>
                  </span>
                  <span className="text-white font-display shrink-0">
                    {a.wins}–{a.losses}–{a.draws}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section className="bg-surface border border-border">
            <header className="px-6 py-4 border-b border-border">
              <h3 className="font-display text-base text-white tracking-wider">
                Recent approval activity
              </h3>
            </header>
            <ol className="divide-y divide-border">
              {recentAudit.length === 0 ? (
                <li className="px-6 py-5 text-sm text-muted">
                  No approvals yet.
                </li>
              ) : (
                recentAudit.map((row) => (
                  <li key={row.id} className="px-6 py-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm text-white">
                          {row.athlete.name}{" "}
                          <span
                            className={`inline-block text-[9px] font-display tracking-wider px-1.5 py-0.5 ml-1 ${
                              row.action === "approved"
                                ? "bg-emerald text-white"
                                : row.action === "rejected"
                                  ? "bg-red-500 text-white"
                                  : "bg-orange-500 text-white"
                            }`}
                          >
                            {row.action.toUpperCase()}
                          </span>
                        </p>
                        {row.note && (
                          <p className="text-xs text-muted mt-1">{row.note}</p>
                        )}
                      </div>
                      <span className="text-[10px] text-muted whitespace-nowrap">
                        {row.createdAt.toISOString().slice(0, 10)}
                      </span>
                    </div>
                  </li>
                ))
              )}
            </ol>
          </section>
        </div>

        {/* ========================================================== */}
        {/* ===               ADMIN FUNCTIONS                        === */}
        {/* ========================================================== */}
        <SectionHeading
          title="Admin Functions"
          subtitle="Tickets, verifications, content and operational tools."
        />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          <QuickTile
            href="/portal/admin/tickets"
            title="Support tickets"
            desc="Fighter queries and issues."
            count={openTickets}
            icon={<TicketCheck className="size-5" />}
            accent={openTickets > 0 ? "gold" : undefined}
          />
          <QuickTile
            href="/portal/admin/verifications"
            title="Verifications"
            desc="Identity / passport verifications."
            count={pendingVerifications}
            icon={<ShieldCheck className="size-5" />}
            accent={pendingVerifications > 0 ? "gold" : undefined}
          />
          <QuickTile
            href="/portal/admin/account-deletions"
            title="Deletion requests"
            desc="Review and process account closures."
            count={pendingDeletions}
            icon={<UserX className="size-5" />}
            accent={pendingDeletions > 0 ? "gold" : undefined}
          />
          <QuickTile
            href="/portal/admin/events"
            title="Events & bouts"
            desc="Schedule, publish and record results."
            count={upcoming + past}
            icon={<Calendar className="size-5" />}
          />
          <QuickTile
            href="/portal/admin/news"
            title="News posts"
            desc="Publish site news."
            icon={<Newspaper className="size-5" />}
          />
          <QuickTile
            href="/portal/admin/inbox"
            title="Inbox"
            desc="Outbound-mail audit trail."
            count={unreadMail}
            icon={<Inbox className="size-5" />}
          />
          <QuickTile
            href="/portal/admin/ranking-requests"
            title="Ranking share requests"
            desc="Mint share links on request."
            count={pendingRankingRequests}
            icon={<ClipboardList className="size-5" />}
          />
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-4">
          <Link
            href="/portal/change-password"
            className="text-xs text-muted hover:text-white underline"
          >
            Change password
          </Link>
          <form action={signOutAction}>
            <button className="text-xs text-muted hover:text-white underline">
              Sign out
            </button>
          </form>
        </div>
      </Container>
    </>
  );
}

// --- Fighter dashboard -----------------------------------------------------
async function FighterDashboard({ userId, name }: { userId: number; name: string }) {
  const profile = await prisma.fighterProfile.findFirst({
    where: { userId },
    include: {
      athlete: {
        include: {
          passport: true,
          rankings: { orderBy: { position: "asc" } },
          fightHistory: true,
        },
      },
      gym: true,
    },
  });

  const pendingJoinCount = profile
    ? await prisma.gymJoinRequest.count({
        where: { userId, status: "pending" },
      })
    : 0;

  const openTickets = await prisma.supportTicket.count({
    where: { userId, status: { in: ["open", "processing", "pending_close"] } },
  });
  const totalTickets = await prisma.supportTicket.count({ where: { userId } });

  // Upcoming fights + pending bout offers for this athlete
  const upcomingFights = profile
    ? await prisma.eventRegistration.findMany({
        where: {
          athleteId: profile.athleteId,
          status: "confirmed",
          event: { status: "Upcoming" },
        },
        include: { event: true },
        orderBy: { event: { startsAt: "asc" } },
      })
    : [];
  const pendingOffers = profile
    ? await prisma.eventRegistration.findMany({
        where: {
          athleteId: profile.athleteId,
          status: { in: ["offered", "accepted"] },
          event: { status: "Upcoming" },
        },
        include: { event: true },
        orderBy: { event: { startsAt: "asc" } },
      })
    : [];

  const isApproved = profile?.approvalStatus === "approved";
  const hasPortrait = !!profile?.athlete.portraitUrl;
  const injuryAnswered = !!profile?.injuryAnsweredAt;
  const hasSocialLink =
    !!profile?.athlete.instagramHandle ||
    !!profile?.athlete.facebookUrl ||
    !!profile?.athlete.tiktokHandle;

  const score = completenessScore({
    approved: isApproved,
    hasPortrait,
    injuryAnswered,
    hasSocialLink,
  });
  const steps = completenessSteps({
    approved: isApproved,
    hasPortrait,
    injuryAnswered,
    hasSocialLink,
  });

  return (
    <>
      <PageHeader eyebrow="Your corner" title={`Hi, ${name}`}>
        {profile?.approvalStatus === "approved"
          ? "Your profile is live. Keep your details up to date."
          : profile?.approvalStatus === "pending_approval"
            ? "Your application is awaiting administrator approval."
            : profile
              ? "Your application was not approved."
              : "No fighter profile linked to your account."}
      </PageHeader>
      <Container className="py-10 space-y-8">
        {/* DOB missing — persistent banner until the fighter fills it in. */}
        {profile && isApproved && !profile.athlete.dateOfBirth && (
          <div
            role="alert"
            className="border-2 border-gold bg-gold/10 rounded-2xl p-4 md:p-5 flex items-start gap-3"
          >
            <span className="font-display text-gold text-lg leading-none mt-0.5">!</span>
            <div className="flex-1">
              <p className="font-display text-sm text-gold tracking-wider uppercase">
                Update your date of birth
              </p>
              <p className="text-xs text-white/85 mt-1">
                Date of birth is now mandatory for every WUCO fighter. Please
                add yours on your profile — this message will stay until you do.
              </p>
            </div>
            <Link
              href="/portal/profile#profile-dob"
              className="shrink-0 bg-gold text-bg px-3 py-1.5 text-xs font-display tracking-wider uppercase rounded-full hover:bg-gold-hi"
            >
              Add now
            </Link>
          </div>
        )}

        {/* Club missing — same pattern, until they pick one or enter free text. */}
        {profile &&
          isApproved &&
          !profile.gymId &&
          !profile.athlete.pendingGymName &&
          pendingJoinCount === 0 && (
            <div
              role="alert"
              className="border-2 border-gold bg-gold/10 rounded-2xl p-4 md:p-5 flex items-start gap-3"
            >
              <span className="font-display text-gold text-lg leading-none mt-0.5">!</span>
              <div className="flex-1">
                <p className="font-display text-sm text-gold tracking-wider uppercase">
                  Add your club
                </p>
                <p className="text-xs text-white/85 mt-1">
                  Your passport and public profile currently show no club.
                  Pick one on your profile — this stays until you do.
                </p>
              </div>
              <Link
                href="/portal/profile#profile-club"
                className="shrink-0 bg-gold text-bg px-3 py-1.5 text-xs font-display tracking-wider uppercase rounded-full hover:bg-gold-hi"
              >
                Add now
              </Link>
            </div>
          )}

        {/* Profile completeness */}
        {profile && isApproved && (
          <div className="bg-surface border border-border rounded-2xl p-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-display text-sm text-gold tracking-wider uppercase">
                Profile completeness
              </h3>
              <span className="font-display text-lg text-white">{score}%</span>
            </div>
            <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald to-gold transition-all"
                style={{ width: `${score}%` }}
              />
            </div>
            <ul className="mt-3 grid grid-cols-2 gap-y-1 text-xs">
              {steps.map((s) => (
                <li
                  key={s.label}
                  className={s.done ? "text-emerald-300" : "text-muted"}
                >
                  {s.done ? "✓" : "○"} {s.label}
                </li>
              ))}
            </ul>
            {score < 100 && (
              <Link
                href="/portal/profile"
                className="inline-block mt-3 text-xs text-gold underline"
              >
                Finish your profile →
              </Link>
            )}
          </div>
        )}
        {profile && (
          <>
            {/* === Analytics row ===================================== */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <StatTile label="Wins" value={profile.athlete.wins} tone="emerald" />
              <StatTile label="Losses" value={profile.athlete.losses} tone="red" />
              <StatTile label="Draws" value={profile.athlete.draws} tone="muted" />
              <StatTile
                label="Win rate"
                value={winRate(profile.athlete.wins, profile.athlete.losses, profile.athlete.draws)}
                tone="gold"
              />
              <StatTile
                label="Best ranking"
                value={
                  profile.athlete.rankings[0]
                    ? `#${profile.athlete.rankings[0].position}`
                    : "—"
                }
                tone="gold"
              />
            </div>

            {/* === Rankings panel =================================== */}
            {profile.athlete.rankings.length > 0 && (
              <section className="bg-surface border border-border rounded-2xl p-6">
                <div className="flex items-baseline justify-between mb-4">
                  <h3 className="font-display text-lg text-white tracking-wider">
                    Your rankings
                  </h3>
                  <Link
                    href="/rankings"
                    className="text-xs text-gold font-display tracking-wider"
                  >
                    FULL RANKINGS →
                  </Link>
                </div>
                <ul className="divide-y divide-border">
                  {profile.athlete.rankings.map((r) => (
                    <li
                      key={r.id}
                      className="flex items-center justify-between py-2 text-sm"
                    >
                      <span className="text-white">
                        {divisionShortLabel(r.division) || r.division}
                      </span>
                      <span className="font-display text-xl text-gold">
                        #{r.position}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* === Pending bout offers / awaiting partner ========== */}
            {pendingOffers.length > 0 && (
              <section className="bg-surface border border-gold rounded-2xl p-6">
                <div className="flex items-baseline justify-between mb-4">
                  <h3 className="font-display text-lg text-gold tracking-wider">
                    Bout requests awaiting your attention
                  </h3>
                  <span className="text-xs text-gold font-display tracking-wider">
                    {pendingOffers.length} PENDING
                  </span>
                </div>
                <ul className="space-y-3">
                  {pendingOffers.map((r) => (
                    <li
                      key={r.id}
                      className="bg-bg border border-border rounded-xl p-4 flex flex-wrap items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-base text-white tracking-wider">
                          {r.event.title}
                        </p>
                        <p className="text-xs text-muted mt-1">
                          {[r.event.startsAt, r.event.venue, r.event.city]
                            .filter(Boolean)
                            .join(" · ") || "Date TBC"}
                        </p>
                        {r.offerOpponent && (
                          <p className="text-xs text-white/85 mt-2">
                            vs <span className="text-gold">{r.offerOpponent}</span>
                            {r.offerDivision && <> · {r.offerDivision}</>}
                            {r.offerSection && <> · {r.offerSection}</>}
                          </p>
                        )}
                        <p className="text-[10px] text-muted mt-2 tracking-wider uppercase">
                          Status: {r.status === "accepted" ? "Waiting on opponent" : "Offer sent — please respond"}
                        </p>
                      </div>
                      <Link
                        href={`/events/${r.eventId}`}
                        className="bg-gold text-bg px-3 py-1.5 font-display text-xs tracking-wider hover:bg-gold-hi rounded shrink-0"
                      >
                        Review →
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* === Upcoming fights ================================== */}
            {upcomingFights.length > 0 && (
              <section className="bg-surface border border-border rounded-2xl p-6">
                <div className="flex items-baseline justify-between mb-4">
                  <h3 className="font-display text-lg text-white tracking-wider">
                    Upcoming fights
                  </h3>
                  <span className="text-xs text-emerald-300 font-display tracking-wider">
                    {upcomingFights.length} CONFIRMED
                  </span>
                </div>
                <ul className="space-y-3">
                  {upcomingFights.map((r) => (
                    <li
                      key={r.id}
                      className="bg-bg border border-border rounded-xl p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-display text-base text-white tracking-wider">
                            {r.event.title}
                          </p>
                          <p className="text-xs text-muted mt-1">
                            {[r.event.startsAt, r.event.venue, r.event.city]
                              .filter(Boolean)
                              .join(" · ") || "Date TBC"}
                          </p>
                          {(r.offerOpponent || r.offerDivision || r.offerSection) && (
                            <p className="text-xs text-white/85 mt-2">
                              {r.offerOpponent && (
                                <>vs <span className="text-gold">{r.offerOpponent}</span></>
                              )}
                              {r.offerDivision && <> · {r.offerDivision}</>}
                              {r.offerSection && <> · {r.offerSection}</>}
                            </p>
                          )}
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <Link
                            href={`/events/${r.eventId}`}
                            className="border border-border text-white px-3 py-1.5 font-display text-xs tracking-wider hover:border-gold rounded"
                          >
                            View event
                          </Link>
                          <details className="relative">
                            <summary className="cursor-pointer inline-block border border-red-500 text-red-200 px-3 py-1.5 font-display text-xs tracking-wider hover:bg-red-500 hover:text-white rounded">
                              Withdraw
                            </summary>
                            <form
                              action={withdrawFromBout}
                              className="mt-3 space-y-2 w-72 absolute right-0 z-10 bg-surface border border-border rounded-xl p-3 shadow-xl"
                            >
                              <input type="hidden" name="event_id" value={r.eventId} />
                              <p className="text-xs text-muted">
                                This cancels your side of the fight. Your
                                opponent will be put back on the interested
                                list and admin will be notified.
                              </p>
                              <textarea
                                name="reason"
                                rows={2}
                                maxLength={1000}
                                placeholder="Reason (optional, emailed to admin)"
                                className="w-full px-2 py-1.5 bg-bg border border-border text-white text-xs rounded"
                              />
                              <button className="w-full bg-red-500 text-white px-3 py-1.5 font-display text-xs tracking-wider hover:bg-red-600 rounded">
                                Confirm withdrawal
                              </button>
                            </form>
                          </details>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}

        {profile && (
          <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
            {/* Fighter Card */}
            <aside className="relative overflow-hidden rounded-2xl border-2 border-gold/50 p-5 shadow-xl bg-gradient-to-br from-[#0a2f23] via-[#0b3d2e] to-[#07251b]">
              <div className="absolute top-3 right-3 text-right">
                <p className="font-display text-[10px] tracking-[0.3em] text-gold uppercase">
                  WUCO Fighter No
                </p>
                <p className="font-display text-xl text-white tracking-wider mt-0.5">
                  {profile.athlete.passport?.fighterNo ?? "— pending —"}
                </p>
              </div>
              <h2 className="font-display text-3xl text-white tracking-wider mt-10">
                {profile.athlete.name}
              </h2>
              {profile.athlete.nickname && (
                <p className="text-xs text-muted mt-1">
                  “{profile.athlete.nickname}”
                </p>
              )}
              <p className="text-xs text-muted mt-2">
                {martialArtName(profile.athlete.martialArt) || "—"}
                {martialArtRequiresClass(profile.athlete.martialArt) && (
                  <> · {classDisplayName(profile.athlete.martialArt, profile.athlete.classCode) || "No class"}</>
                )}
                {" · "}{divisionDisplayName(profile.athlete.gender, profile.athlete.division) || "—"}
              </p>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                <div className="bg-black/30 border border-gold/30 rounded-lg py-3">
                  <div className="font-display text-3xl text-white">{profile.athlete.wins}</div>
                  <div className="text-[10px] tracking-wider text-gold">WINS</div>
                </div>
                <div className="bg-black/30 border border-gold/30 rounded-lg py-3">
                  <div className="font-display text-3xl text-white">{profile.athlete.losses}</div>
                  <div className="text-[10px] tracking-wider text-gold">LOSSES</div>
                </div>
                <div className="bg-black/30 border border-gold/30 rounded-lg py-3">
                  <div className="font-display text-3xl text-white">{profile.athlete.draws}</div>
                  <div className="text-[10px] tracking-wider text-gold">DRAWS</div>
                </div>
              </div>
              <p className="text-[10px] text-muted mt-4 text-center">
                Status:{" "}
                <span
                  className={`font-display tracking-wider ${
                    profile.approvalStatus === "approved"
                      ? "text-emerald-400"
                      : profile.approvalStatus === "pending_approval"
                        ? "text-gold"
                        : "text-red-400"
                  }`}
                >
                  {profile.approvalStatus.replace("_", " ")}
                </span>
              </p>
              <div className="flex gap-2 mt-5">
                {profile.athlete.passport?.fighterNo ? (
                  <Link
                    href={`/passport/${profile.athlete.passport.fighterNo}`}
                    target="_blank"
                    className="flex-1 bg-gold text-bg py-2.5 text-center font-display font-bold text-xs tracking-wider rounded-full hover:bg-gold-hi"
                  >
                    DIGITAL PASSPORT →
                  </Link>
                ) : (
                  <span className="flex-1 text-center text-[10px] text-muted py-2.5">
                    Passport issued on approval
                  </span>
                )}
                <Link
                  href="/portal/profile"
                  className="flex-1 border border-gold text-white py-2.5 text-center font-display font-bold text-xs tracking-wider rounded-full hover:bg-gold hover:text-bg"
                >
                  EDIT PROFILE →
                </Link>
              </div>
            </aside>

            {/* Side details */}
            <section className="space-y-4">
              <div className="bg-surface border border-border rounded-2xl p-6">
                <h3 className="font-display text-lg text-white tracking-wider mb-3">
                  Overview
                </h3>
                <dl className="grid grid-cols-2 gap-y-2 text-sm">
                  <dt className="text-muted">Record</dt>
                  <dd className="text-white font-display">
                    {profile.athlete.wins}–{profile.athlete.losses}–{profile.athlete.draws}
                  </dd>
                  <dt className="text-muted">Discipline</dt>
                  <dd className="text-white">
                    {martialArtName(profile.athlete.martialArt) || "—"}
                  </dd>
                  <dt className="text-muted">Class</dt>
                  <dd className="text-white">
                    {martialArtRequiresClass(profile.athlete.martialArt)
                      ? (classDisplayName(profile.athlete.martialArt, profile.athlete.classCode) || "—")
                      : "—"}
                  </dd>
                  <dt className="text-muted">Division</dt>
                  <dd className="text-white">{divisionDisplayName(profile.athlete.gender, profile.athlete.division) || "—"}</dd>
                  <dt className="text-muted">Nationality</dt>
                  <dd className="text-white">{profile.athlete.country || "—"}</dd>
                  <dt className="text-muted">Gym</dt>
                  <dd className="text-white">{profile.gym?.name ?? "Independent"}</dd>
                </dl>
                {profile.reviewNote && (
                  <div className="mt-4 p-3 rounded-lg bg-black/30 border border-border text-xs text-muted">
                    Admin note: {profile.reviewNote}
                  </div>
                )}
              </div>
              <div className="bg-surface border border-border rounded-2xl p-6">
                <h3 className="font-display text-lg text-white tracking-wider mb-3">
                  Discover
                </h3>
                <ul className="space-y-2 text-sm text-muted">
                  <li>— Browse <Link className="text-gold underline" href="/events">upcoming events</Link>.</li>
                  <li>— Explore <Link className="text-gold underline" href="/clubs">clubs</Link> near you.</li>
                  <li>— View the full <Link className="text-gold underline" href="/rankings">national rankings</Link>.</li>
                </ul>
              </div>
            </section>
          </div>
        )}

        {/* === Fighter functions =================================== */}
        {profile && (
          <>
            <SectionHeading
              title="Your toolkit"
              subtitle="Passport, profile, bouts and support in one place."
            />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <QuickTile
                href={
                  profile.athlete.passport?.fighterNo
                    ? `/passport/${profile.athlete.passport.fighterNo}`
                    : "/portal"
                }
                title="Fighter passport"
                desc={
                  profile.athlete.passport?.fighterNo
                    ? "View and share your digital passport."
                    : "Issued once your application is approved."
                }
                icon={<Trophy className="size-5" />}
              />
              <QuickTile
                href="/portal/profile"
                title="Profile management"
                desc="Edit your details, portrait and record."
                icon={<Users className="size-5" />}
              />
              <QuickTile
                href="/portal/requests"
                title="Bout requests"
                desc="Review and respond to bout offers."
                count={pendingOffers.length || undefined}
                icon={<Swords className="size-5" />}
                accent={pendingOffers.length > 0 ? "gold" : undefined}
              />
              <QuickTile
                href="/portal/tickets"
                title="Support tickets"
                desc="Raise and track questions with admin."
                count={totalTickets || undefined}
                icon={<TicketCheck className="size-5" />}
                accent={openTickets > 0 ? "gold" : undefined}
              />
            </div>
          </>
        )}

        <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-border">
          <Link
            href="/portal/change-password"
            className="text-xs text-muted hover:text-white underline"
          >
            Change password
          </Link>
          <form action={signOutAction}>
            <button className="text-xs text-muted hover:text-white underline">
              Sign out
            </button>
          </form>
        </div>
      </Container>
    </>
  );
}

// --- Components ------------------------------------------------------------
function Kpi({
  icon,
  value,
  label,
  href,
  accent,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
  href?: string;
  accent?: "gold";
}) {
  const Tag = href ? Link : "div";
  return (
    <Tag
      // @ts-expect-error - Link href prop
      href={href}
      className={`block bg-surface border border-border p-5 transition-colors ${
        href ? "hover:border-gold" : ""
      } ${accent === "gold" ? "border-gold" : ""}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-gold">{icon}</span>
      </div>
      <div className="font-display text-4xl text-white mt-3">{value}</div>
      <div className="text-xs text-muted mt-1 tracking-wider uppercase">
        {label}
      </div>
    </Tag>
  );
}

function QuickTile({
  href,
  title,
  desc,
  count,
  icon,
  accent,
}: {
  href: string;
  title: string;
  desc?: string;
  count?: number;
  icon?: React.ReactNode;
  accent?: "gold";
}) {
  return (
    <Link
      href={href}
      className={`block bg-surface border p-5 hover:border-gold transition-colors ${
        accent === "gold" ? "border-gold" : "border-border"
      }`}
    >
      <div className="flex items-start justify-between">
        {icon && <span className="text-gold">{icon}</span>}
        {typeof count === "number" && (
          <span className="font-display text-2xl text-white leading-none">
            {count}
          </span>
        )}
      </div>
      <h3 className="font-display text-base text-white tracking-wider mt-3">
        {title}
      </h3>
      {desc && <p className="text-xs text-muted mt-1">{desc}</p>}
      <span className="text-gold text-xs font-display tracking-wider mt-2 inline-block">
        OPEN →
      </span>
    </Link>
  );
}

function SectionHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="border-l-4 border-gold pl-4">
      <h2 className="font-display text-2xl text-white tracking-wider uppercase">
        {title}
      </h2>
      {subtitle && (
        <p className="text-xs text-muted mt-1 tracking-wider">{subtitle}</p>
      )}
    </div>
  );
}

function StatusBreakdown({
  approved,
  pending,
  rejected,
}: {
  approved: number;
  pending: number;
  rejected: number;
}) {
  const total = approved + pending + rejected;
  if (total === 0) return <p className="text-sm text-muted">No applications yet.</p>;
  const pct = (n: number) => `${((n / total) * 100).toFixed(0)}%`;
  return (
    <div className="space-y-4">
      <div className="h-5 flex rounded overflow-hidden border border-border">
        <div
          style={{ width: pct(approved) }}
          title={`Approved ${approved}`}
          className="bg-emerald"
        />
        <div
          style={{ width: pct(pending) }}
          title={`Pending ${pending}`}
          className="bg-gold"
        />
        <div
          style={{ width: pct(rejected) }}
          title={`Rejected ${rejected}`}
          className="bg-red-500"
        />
      </div>
      <div className="grid grid-cols-3 gap-4 text-sm">
        <Legend color="bg-emerald" value={approved} label="Approved" />
        <Legend color="bg-gold" value={pending} label="Pending" />
        <Legend color="bg-red-500" value={rejected} label="Declined" />
      </div>
    </div>
  );
}

function Legend({
  color,
  value,
  label,
}: {
  color: string;
  value: number;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className={`inline-block size-3 ${color}`} />
      <span className="text-white font-display">
        {value}
      </span>
      <span className="text-xs text-muted tracking-wider uppercase">
        {label}
      </span>
    </div>
  );
}

function StatTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: number | string;
  tone: "emerald" | "red" | "gold" | "muted";
}) {
  const color =
    tone === "emerald"
      ? "text-emerald-400"
      : tone === "red"
        ? "text-red-400"
        : tone === "gold"
          ? "text-gold"
          : "text-white";
  return (
    <div className="bg-surface border border-border p-5 rounded-2xl">
      <div className={`font-display text-4xl ${color}`}>{value}</div>
      <div className="text-xs text-muted mt-1 tracking-wider uppercase">
        {label}
      </div>
    </div>
  );
}

function winRate(w: number, l: number, d: number): string {
  const total = w + l + d;
  if (total === 0) return "—";
  return `${Math.round((w / total) * 100)}%`;
}
