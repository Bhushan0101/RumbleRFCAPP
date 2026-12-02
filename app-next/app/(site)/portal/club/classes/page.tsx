import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { ClubTabsBar } from "@/components/site/club-tabs-bar";
import { ClubTimetableImageForm } from "@/components/forms/club-timetable-image-form";
import { ClubClassesForm, type GymClassRow } from "@/components/forms/club-classes-form";
import { ClubPassesForm, type GymProductRow } from "@/components/forms/club-passes-form";
import { requireClubSession } from "../_lib";

export const metadata = { title: "Club · Classes & Bookings" };

const KIND_LABEL: Record<string, string> = {
  day_pass: "Day pass",
  weekly_pass: "Weekly pass",
  monthly_pass: "Monthly pass",
  per_class: "Per-class drop-in",
};

const STATUS_STYLES: Record<string, string> = {
  paid: "bg-emerald text-white",
  pending_payment: "bg-gold text-bg",
  cancelled: "bg-red-500 text-white",
};

export default async function ClubClassesPage() {
  const session = await requireClubSession();

  const gym = await prisma.gym.findFirst({
    where: { ownerId: Number(session.user.id) },
    include: {
      classes: { orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] },
      products: { orderBy: { id: "asc" } },
    },
  });
  if (!gym) redirect("/portal/club");

  // Recent bookings scoped to this gym's classes.
  const bookings = await prisma.classBooking.findMany({
    where: { class: { gymId: gym.id } },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      class: true,
      user: true,
    },
  });

  if (gym.status !== "active") {
    return (
      <>
        <PageHeader eyebrow="Club portal" title="Classes & Bookings">
          Unlocks once your club is approved by a W.U.C.O admin.
        </PageHeader>
        <Container className="py-10 space-y-6">
          <ClubTabsBar />
          <section className="bg-surface border border-gold/40 rounded-xl p-5">
            <p className="text-sm text-muted">
              Your club is {gym.status.replace("_", " ")}. Once W.U.C.O
              approves your club onto the federation, this section unlocks
              and you can upload a timetable image, add structured classes
              and configure passes.
            </p>
          </section>
        </Container>
      </>
    );
  }

  return (
    <>
      <PageHeader eyebrow="Club portal" title="Classes & Bookings">
        Timetable, structured class list, passes/pricing and bookings.
      </PageHeader>
      <Container className="py-10 space-y-6">
        <ClubTabsBar />

        <section className="bg-surface border border-border rounded-xl p-5">
          <header className="mb-4">
            <h2 className="font-display text-lg text-white tracking-wider">
              Weekly timetable image
            </h2>
            <p className="text-xs text-muted mt-1">
              Shown at the top of your public club page.
            </p>
          </header>
          <ClubTimetableImageForm initialUrl={gym.timetableImageUrl ?? ""} />
        </section>

        <section className="bg-surface border border-border rounded-xl p-5">
          <header className="mb-4">
            <h2 className="font-display text-lg text-white tracking-wider">
              Weekly classes
            </h2>
            <p className="text-xs text-muted mt-1">
              Each class becomes a bookable slot on your public page.
            </p>
          </header>
          <ClubClassesForm
            classes={gym.classes.map<GymClassRow>((c) => ({
              id: c.id,
              title: c.title,
              discipline: c.discipline,
              dayOfWeek: c.dayOfWeek,
              startTime: c.startTime,
              durationMinutes: c.durationMinutes,
              capacity: c.capacity,
              perClassPriceCents: c.perClassPriceCents ?? null,
              revolutUrl: c.revolutUrl,
              colour: c.colour,
            }))}
          />
        </section>

        <section className="bg-surface border border-border rounded-xl p-5">
          <header className="mb-4">
            <h2 className="font-display text-lg text-white tracking-wider">
              Passes &amp; pricing
            </h2>
            <p className="text-xs text-muted mt-1">
              Day / week / month passes and per-class drop-in.
            </p>
          </header>
          <ClubPassesForm
            products={gym.products.map<GymProductRow>((p) => ({
              id: p.id,
              kind: p.kind,
              title: p.title,
              priceCents: p.priceCents,
              revolutUrl: p.revolutUrl,
              active: p.active,
            }))}
          />
        </section>

        <section className="bg-surface border border-border rounded-xl p-5 overflow-x-auto">
          <header className="mb-4">
            <h2 className="font-display text-lg text-white tracking-wider">
              Recent bookings
            </h2>
            <p className="text-xs text-muted mt-1">
              Last {bookings.length} booking{bookings.length === 1 ? "" : "s"} across your classes.
            </p>
          </header>
          {bookings.length === 0 ? (
            <p className="text-sm text-muted">No bookings yet.</p>
          ) : (
            <table className="w-full text-sm min-w-[720px]">
              <thead className="text-left text-[10px] text-gold font-display tracking-wider bg-surface-3">
                <tr>
                  <th className="px-3 py-2">Booked</th>
                  <th className="px-3 py-2">For</th>
                  <th className="px-3 py-2">Class</th>
                  <th className="px-3 py-2">Attendee</th>
                  <th className="px-3 py-2">Contact</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="text-muted">
                {bookings.map((b) => {
                  const attendee = b.user?.name || b.guestName || "—";
                  const contact = b.user?.email || b.guestEmail || "—";
                  return (
                    <tr key={b.id} className="border-t border-border">
                      <td className="px-3 py-2 text-xs whitespace-nowrap">
                        {b.createdAt.toISOString().slice(0, 10)}
                      </td>
                      <td className="px-3 py-2 text-xs whitespace-nowrap">
                        {b.bookedForDate || "—"}
                      </td>
                      <td className="px-3 py-2 text-white">
                        {b.class.title}{" "}
                        <span className="text-[10px] text-muted">
                          ({KIND_LABEL[b.class.discipline] ?? b.class.discipline})
                        </span>
                      </td>
                      <td className="px-3 py-2 text-white">{attendee}</td>
                      <td className="px-3 py-2 text-xs">{contact}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`inline-block text-[9px] font-display tracking-wider px-1.5 py-0.5 ${
                            STATUS_STYLES[b.status] || "bg-border text-white"
                          }`}
                        >
                          {b.status.replace(/_/g, " ").toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      </Container>
    </>
  );
}
