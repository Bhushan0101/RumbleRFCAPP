import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "Admin · Class bookings" };

const STATUS_STYLES: Record<string, string> = {
  paid: "bg-emerald text-white",
  pending_payment: "bg-gold text-bg",
  cancelled: "bg-red-500 text-white",
};

export default async function AdminBookingsPage() {
  const session = await auth();
  if (session?.user?.role !== "admin") redirect("/portal/sign-in");

  const bookings = await prisma.classBooking.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      class: { include: { gym: true } },
      user: true,
    },
  });

  return (
    <>
      <PageHeader eyebrow="Administrator" title="Class bookings">
        Every booking made across affiliated clubs, with payment status.
      </PageHeader>
      <Container className="py-10">
        <div className="mb-6">
          <Link
            href="/portal"
            className="text-xs text-gold font-display tracking-wider"
          >
            ← Back to portal
          </Link>
        </div>

        {bookings.length === 0 ? (
          <EmptyState
            title="No bookings yet."
            description="Bookings show here as soon as fighters or guests book a class."
          />
        ) : (
          <section className="bg-surface border border-border overflow-x-auto">
            <table className="w-full text-sm min-w-[720px]">
              <thead className="text-left text-[10px] text-gold font-display tracking-wider bg-surface-3">
                <tr>
                  <th className="px-4 py-3">Booked</th>
                  <th className="px-4 py-3">For date</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Gym</th>
                  <th className="px-4 py-3">Attendee</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="text-muted">
                {bookings.map((b) => {
                  const attendee =
                    b.user?.name || b.guestName || "—";
                  const contact =
                    b.user?.email || b.guestEmail || "—";
                  return (
                    <tr key={b.id} className="border-t border-border">
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        {b.createdAt.toISOString().slice(0, 10)}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        {b.bookedForDate || "—"}
                      </td>
                      <td className="px-4 py-3 text-white">{b.class.title}</td>
                      <td className="px-4 py-3">{b.class.gym.name}</td>
                      <td className="px-4 py-3 text-white">{attendee}</td>
                      <td className="px-4 py-3 text-xs">{contact}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block text-[9px] font-display tracking-wider px-1.5 py-0.5 ${
                            STATUS_STYLES[b.status] ||
                            "bg-border text-white"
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
          </section>
        )}
      </Container>
    </>
  );
}
