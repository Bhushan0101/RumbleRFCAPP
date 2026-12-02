import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { withdrawFromBout } from "@/app/actions/event-flow";

export const metadata = { title: "Bout requests" };

const STATUS_STYLES: Record<string, { label: string; cls: string }> = {
  offered: { label: "Offer received", cls: "bg-gold text-bg" },
  accepted: { label: "You accepted — awaiting opponent", cls: "bg-emerald text-white" },
  confirmed: { label: "Confirmed", cls: "bg-emerald text-white" },
  interested: { label: "Interested — admin reviewing", cls: "bg-border text-white" },
};

export default async function BoutRequestsPage() {
  const session = await auth();
  if (!session?.user) redirect("/portal/sign-in");
  if (session.user.role !== "fighter") redirect("/portal");

  const profile = await prisma.fighterProfile.findFirst({
    where: { userId: Number(session.user.id) },
    include: { athlete: true },
  });
  if (!profile) redirect("/portal/pending");
  if (profile.approvalStatus !== "approved") redirect("/portal/pending");

  const registrations = await prisma.eventRegistration.findMany({
    where: {
      athleteId: profile.athleteId,
      status: { in: ["offered", "accepted", "confirmed", "interested"] },
      event: { status: "Upcoming" },
    },
    include: {
      event: true,
    },
    orderBy: { event: { startsAt: "asc" } },
  });

  // Fetch any gyms that raised interest on behalf of this fighter.
  const gymIds = Array.from(
    new Set(
      registrations
        .map((r) => r.raisedByGymId)
        .filter((id): id is number => typeof id === "number"),
    ),
  );
  const gymsById = new Map<number, string>();
  if (gymIds.length > 0) {
    const gyms = await prisma.gym.findMany({
      where: { id: { in: gymIds } },
      select: { id: true, name: true },
    });
    for (const g of gyms) gymsById.set(g.id, g.name);
  }

  const grouped = {
    offered: registrations.filter((r) => r.status === "offered"),
    accepted: registrations.filter((r) => r.status === "accepted"),
    confirmed: registrations.filter((r) => r.status === "confirmed"),
    interested: registrations.filter((r) => r.status === "interested"),
  };

  return (
    <>
      <PageHeader eyebrow="Your corner" title="Bout requests">
        Every open bout offer, confirmed fight, and raised interest tied to
        your profile.
      </PageHeader>
      <Container className="py-10 space-y-8">
        <div className="flex justify-between items-center">
          <Link
            href="/portal"
            className="text-xs text-gold font-display tracking-wider"
          >
            ← Back to dashboard
          </Link>
          <Link
            href="/events"
            className="text-xs text-gold font-display tracking-wider"
          >
            Browse upcoming events ↗
          </Link>
        </div>

        {registrations.length === 0 ? (
          <EmptyState
            title="No open bout requests."
            description="When admin offers you a bout or your gym raises interest on your behalf, it shows here."
          />
        ) : (
          <>
            {grouped.offered.length > 0 && (
              <RequestGroup
                heading="Offers awaiting your response"
                items={grouped.offered}
                athleteName={profile.athlete.name}
                gymsById={gymsById}
              />
            )}
            {grouped.accepted.length > 0 && (
              <RequestGroup
                heading="Accepted — waiting on opponent"
                items={grouped.accepted}
                athleteName={profile.athlete.name}
                gymsById={gymsById}
              />
            )}
            {grouped.confirmed.length > 0 && (
              <RequestGroup
                heading="Confirmed fights"
                items={grouped.confirmed}
                athleteName={profile.athlete.name}
                gymsById={gymsById}
              />
            )}
            {grouped.interested.length > 0 && (
              <RequestGroup
                heading="Interests registered"
                items={grouped.interested}
                athleteName={profile.athlete.name}
                gymsById={gymsById}
              />
            )}
          </>
        )}
      </Container>
    </>
  );
}

type RegRow = Awaited<ReturnType<typeof getRegistrations>>[number];

async function getRegistrations() {
  return prisma.eventRegistration.findMany({
    include: { event: true },
  });
}

function RequestGroup({
  heading,
  items,
  athleteName,
  gymsById,
}: {
  heading: string;
  items: RegRow[];
  athleteName: string;
  gymsById: Map<number, string>;
}) {
  return (
    <section>
      <h2 className="font-display text-base text-gold tracking-wider uppercase mb-3">
        {heading}
      </h2>
      <ul className="space-y-3">
        {items.map((r) => {
          const style = STATUS_STYLES[r.status] ?? {
            label: r.status,
            cls: "bg-border text-white",
          };
          const raisedByGymName =
            r.raisedByGymId != null ? gymsById.get(r.raisedByGymId) : undefined;
          const originLabel = raisedByGymName
            ? `Raised by ${raisedByGymName} on behalf of ${athleteName}`
            : r.addedById
              ? "Raised by W.U.C.O admin"
              : `Raised by ${athleteName} (self-registered)`;
          return (
            <li
              key={r.id}
              className="bg-surface border border-border rounded-xl p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg text-white tracking-wider">
                    {r.event.title}
                  </p>
                  <p className="text-xs text-muted mt-1">
                    {[r.event.startsAt, r.event.venue, r.event.city]
                      .filter(Boolean)
                      .join(" · ") || "Date TBC"}
                  </p>
                </div>
                <span
                  className={`inline-block text-[10px] font-display tracking-wider px-2 py-1 ${style.cls}`}
                >
                  {style.label.toUpperCase()}
                </span>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs pt-2 border-t border-border">
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-muted">Origin</dt>
                  <dd className="text-white">{originLabel}</dd>
                </div>
                {r.offerOpponent && (
                  <div>
                    <dt className="text-[10px] uppercase tracking-wider text-muted">Opponent</dt>
                    <dd className="text-gold font-display">{r.offerOpponent}</dd>
                  </div>
                )}
                {r.offerDivision && (
                  <div>
                    <dt className="text-[10px] uppercase tracking-wider text-muted">Division</dt>
                    <dd className="text-white">{r.offerDivision}</dd>
                  </div>
                )}
                {r.offerSection && (
                  <div>
                    <dt className="text-[10px] uppercase tracking-wider text-muted">Card section</dt>
                    <dd className="text-white">{r.offerSection}</dd>
                  </div>
                )}
                {r.offerNote && (
                  <div className="sm:col-span-2">
                    <dt className="text-[10px] uppercase tracking-wider text-muted">Note from admin</dt>
                    <dd className="text-white/85 whitespace-pre-wrap">{r.offerNote}</dd>
                  </div>
                )}
                {r.offerSentAt && (
                  <div>
                    <dt className="text-[10px] uppercase tracking-wider text-muted">Offer sent</dt>
                    <dd className="text-white">
                      {r.offerSentAt.toISOString().slice(0, 10)}
                    </dd>
                  </div>
                )}
                {r.confirmedAt && (
                  <div>
                    <dt className="text-[10px] uppercase tracking-wider text-muted">Confirmed</dt>
                    <dd className="text-white">
                      {r.confirmedAt.toISOString().slice(0, 10)}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="flex flex-wrap gap-2 pt-2">
                <Link
                  href={`/events/${r.eventId}`}
                  className="bg-gold text-bg px-4 py-2 font-display text-xs tracking-wider hover:bg-gold-hi rounded"
                >
                  {r.status === "offered" ? "Respond on event page →" : "View event →"}
                </Link>
                {(r.status === "accepted" || r.status === "confirmed") && (
                  <details>
                    <summary className="cursor-pointer inline-block border border-red-500 text-red-200 px-4 py-2 font-display text-xs tracking-wider hover:bg-red-500 hover:text-white rounded">
                      Withdraw
                    </summary>
                    <form
                      action={withdrawFromBout}
                      className="mt-3 space-y-2 w-full max-w-md"
                    >
                      <input type="hidden" name="event_id" value={r.eventId} />
                      <p className="text-xs text-muted">
                        {r.status === "confirmed"
                          ? "This cancels the confirmed bout. Your opponent goes back on the interested list and admin is notified."
                          : "This cancels your acceptance. Your opponent is reset to interested and admin is notified."}
                      </p>
                      <textarea
                        name="reason"
                        rows={2}
                        maxLength={1000}
                        placeholder="Reason (optional, emailed to admin)"
                        className="w-full px-2 py-1.5 bg-bg border border-border text-white text-xs rounded"
                      />
                      <button className="bg-red-500 text-white px-3 py-1.5 font-display text-xs tracking-wider hover:bg-red-600 rounded">
                        Confirm withdrawal
                      </button>
                    </form>
                  </details>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
