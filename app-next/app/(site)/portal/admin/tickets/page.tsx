import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import {
  TICKET_CATEGORY_LABEL,
  TICKET_STATUS_LABEL,
  TICKET_STATUSES,
  type TicketCategory,
  type TicketStatus,
} from "@/lib/tickets";

export const metadata = { title: "Admin · Support tickets" };
export const dynamic = "force-dynamic";

const STATUS_BADGE: Record<TicketStatus, string> = {
  open: "bg-gold/20 text-gold border border-gold/40",
  processing: "bg-orange-500/20 text-orange-200 border border-orange-400/40",
  pending_close: "bg-emerald/20 text-emerald-200 border border-emerald/40",
  closed: "bg-border text-muted",
};

export default async function AdminTicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; category?: string }>;
}) {
  const session = await auth();
  if (session?.user?.role !== "admin") redirect("/portal/sign-in");

  const { status, category } = await searchParams;
  const where: { status?: string; category?: string } = {};
  if (status && (TICKET_STATUSES as readonly string[]).includes(status)) {
    where.status = status;
  }
  if (category) {
    where.category = category;
  }

  const [tickets, counts] = await Promise.all([
    prisma.supportTicket.findMany({
      where,
      orderBy: { lastMessageAt: "desc" },
      include: {
        user: { select: { name: true, email: true } },
        _count: { select: { messages: true } },
      },
    }),
    prisma.supportTicket.groupBy({
      by: ["status"],
      _count: true,
    }),
  ]);
  const countBy = Object.fromEntries(
    counts.map((c) => [c.status, c._count]),
  ) as Record<string, number>;
  const totalAll = Object.values(countBy).reduce((a, b) => a + b, 0);

  return (
    <>
      <PageHeader eyebrow="Administrator" title="Support tickets">
        Every open thread between fighters and the W.U.C.O team.
      </PageHeader>
      <Container className="py-10">
        <div className="mb-6">
          <Link
            href="/portal"
            className="text-xs text-gold font-display tracking-wider"
          >
            ← Back to dashboard
          </Link>
        </div>

        <nav className="flex flex-wrap gap-2 mb-6">
          {(
            [
              ["", "All", totalAll],
              ["open", "Open", countBy.open ?? 0],
              ["processing", "Processing", countBy.processing ?? 0],
              ["pending_close", "Awaiting confirm", countBy.pending_close ?? 0],
              ["closed", "Closed", countBy.closed ?? 0],
            ] as const
          ).map(([val, lbl, n]) => {
            const active = (status ?? "") === val;
            const href = val
              ? `?status=${val}${category ? `&category=${category}` : ""}`
              : category
                ? `?category=${category}`
                : "/portal/admin/tickets";
            return (
              <Link
                key={lbl}
                href={href}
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

        {tickets.length === 0 ? (
          <EmptyState title="No tickets match this view." />
        ) : (
          <ul className="space-y-2">
            {tickets.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/portal/admin/tickets/${t.id}`}
                  className="block bg-surface border border-border rounded-lg px-4 py-3 hover:border-gold"
                >
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-display text-[10px] tracking-wider text-gold uppercase">
                      {TICKET_CATEGORY_LABEL[t.category as TicketCategory] ??
                        t.category}
                      :
                    </span>
                    <span className="text-white font-display tracking-wider">
                      {t.subject}
                    </span>
                    <span
                      className={`inline-block px-2 py-0.5 text-[10px] tracking-wider font-display rounded-full ${
                        STATUS_BADGE[t.status as TicketStatus] ??
                        "bg-border text-white"
                      }`}
                    >
                      {TICKET_STATUS_LABEL[t.status as TicketStatus] ??
                        t.status}
                    </span>
                  </div>
                  <p className="text-xs text-muted mt-1">
                    #{t.id} · opened by{" "}
                    <span className="text-white">{t.user.name}</span>{" "}
                    &lt;{t.user.email}&gt; · {t._count.messages} message
                    {t._count.messages === 1 ? "" : "s"} · last activity{" "}
                    {t.lastMessageAt.toISOString().slice(0, 10)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </>
  );
}
