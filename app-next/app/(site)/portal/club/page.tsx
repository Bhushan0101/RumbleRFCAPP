import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { ClubTabsBar } from "@/components/site/club-tabs-bar";
import { requireClubSession } from "./_lib";
import {
  Users,
  Trophy,
  Calendar,
  Image as ImageIcon,
  UserCog,
  Settings,
  Mail,
  LifeBuoy,
} from "lucide-react";

export const metadata = { title: "Club portal" };

export default async function ClubOverviewPage() {
  const session = await requireClubSession();

  const gym = await prisma.gym.findFirst({
    where: { ownerId: Number(session.user.id) },
    include: {
      fighters: {
        where: { approvalStatus: "approved" },
        include: { athlete: true },
      },
      joinReqs: { where: { status: "pending" }, select: { id: true } },
      _count: { select: { classes: true, photos: true, products: true } },
    },
  });

  if (!gym) {
    return (
      <>
        <PageHeader eyebrow="Club portal" title="No club linked">
          No club is linked to this account.
        </PageHeader>
        <Container className="py-10">
          <p className="text-sm text-muted">
            Ask a W.U.C.O admin to assign you as the owner of a club record.
          </p>
        </Container>
      </>
    );
  }

  // Aggregate fighter W-L-D totals across the approved roster.
  const totals = gym.fighters.reduce(
    (acc, f) => ({
      wins: acc.wins + f.athlete.wins,
      losses: acc.losses + f.athlete.losses,
      draws: acc.draws + f.athlete.draws,
    }),
    { wins: 0, losses: 0, draws: 0 },
  );

  const upcomingBookings = await prisma.classBooking.count({
    where: { class: { gymId: gym.id } },
  });

  const openTickets = await prisma.supportTicket.count({
    where: {
      userId: Number(session.user.id),
      status: { in: ["open", "processing", "pending_close"] },
    },
  });

  return (
    <>
      <PageHeader eyebrow="Club portal" title={gym.name}>
        Overview of your club, roster and operations.
      </PageHeader>
      <Container className="py-10 space-y-8">
        <ClubTabsBar />

        {/* KPI row */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <Kpi label="Fighters" value={gym.fighters.length} icon={<Users className="size-5" />} />
          <Kpi label="Wins" value={totals.wins} tone="emerald" icon={<Trophy className="size-5" />} />
          <Kpi label="Losses" value={totals.losses} tone="red" />
          <Kpi label="Draws" value={totals.draws} tone="muted" />
          <Kpi label="Classes" value={gym._count.classes} icon={<Calendar className="size-5" />} />
          <Kpi label="Bookings" value={upcomingBookings} icon={<Mail className="size-5" />} />
        </div>

        {/* Pending join requests nudge */}
        {gym.joinReqs.length > 0 && (
          <section className="bg-surface border border-gold rounded-xl p-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg text-white tracking-wider">
                {gym.joinReqs.length} pending join request{gym.joinReqs.length === 1 ? "" : "s"}
              </h2>
              <p className="text-xs text-muted mt-1">
                Review and approve fighters who want to affiliate with your club.
              </p>
            </div>
            <Link
              href="/portal/club/fighters"
              className="bg-gold text-bg px-4 py-2 font-display text-xs tracking-wider hover:bg-gold-hi rounded shrink-0"
            >
              Review →
            </Link>
          </section>
        )}

        {/* Toolkit tiles */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <Tile
            href="/portal/club/manage"
            title="Club Management"
            desc="Edit your club name, about, address, logo and hero image."
            icon={<Settings className="size-5" />}
          />
          <Tile
            href="/portal/club/coach"
            title="Coach Profile"
            desc="Update head coach bio, qualifications and photo."
            icon={<UserCog className="size-5" />}
          />
          <Tile
            href="/portal/club/gallery"
            title="Gallery"
            desc={`Photos shown on your public page (${gym._count.photos}).`}
            icon={<ImageIcon className="size-5" />}
          />
          <Tile
            href="/portal/club/classes"
            title="Classes & Bookings"
            desc={`Timetable, class list and passes (${gym._count.classes} · ${gym._count.products}).`}
            icon={<Calendar className="size-5" />}
          />
          <Tile
            href="/portal/club/fighters"
            title="Fighters"
            desc={`Roster, invites, raise event interest (${gym.fighters.length}).`}
            icon={<Users className="size-5" />}
          />
          <Tile
            href="/portal/tickets"
            title="Support tickets"
            desc={
              openTickets > 0
                ? `${openTickets} open with W.U.C.O admin. Reply or create a new one.`
                : "Open a ticket with the W.U.C.O admin team."
            }
            icon={<LifeBuoy className="size-5" />}
            accent={openTickets > 0}
          />
          {gym.slug && (
            <Tile
              href={`/clubs/${gym.slug}`}
              title="Public club page ↗"
              desc="See how fighters see your club."
              icon={<Trophy className="size-5" />}
              external
            />
          )}
        </div>
      </Container>
    </>
  );
}

function Kpi({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon?: React.ReactNode;
  tone?: "emerald" | "red" | "muted";
}) {
  const valueColor =
    tone === "emerald"
      ? "text-emerald-400"
      : tone === "red"
        ? "text-red-400"
        : "text-white";
  return (
    <div className="bg-surface border border-border p-5 rounded-2xl">
      {icon && <span className="text-gold">{icon}</span>}
      <div className={`font-display text-3xl mt-3 ${valueColor}`}>{value}</div>
      <div className="text-xs text-muted mt-1 tracking-wider uppercase">{label}</div>
    </div>
  );
}

function Tile({
  href,
  title,
  desc,
  icon,
  external,
  accent,
}: {
  href: string;
  title: string;
  desc: string;
  icon: React.ReactNode;
  external?: boolean;
  accent?: boolean;
}) {
  return (
    <Link
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`block bg-surface border rounded-2xl p-5 transition-colors hover:border-gold ${
        accent ? "border-gold" : "border-border"
      }`}
    >
      <span className="text-gold">{icon}</span>
      <h3 className="font-display text-base text-white tracking-wider mt-3">
        {title}
      </h3>
      <p className="text-xs text-muted mt-1">{desc}</p>
      <span className="text-gold text-xs font-display tracking-wider mt-2 inline-block">
        OPEN →
      </span>
    </Link>
  );
}
