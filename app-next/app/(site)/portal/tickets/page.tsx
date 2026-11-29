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
  type TicketCategory,
  type TicketStatus,
} from "@/lib/tickets";

export const metadata = { title: "Support tickets" };
export const dynamic = "force-dynamic";

const STATUS_BADGE: Record<TicketStatus, string> = {
  open: "bg-gold/20 text-gold border border-gold/40",
  processing: "bg-orange-500/20 text-orange-200 border border-orange-400/40",
  pending_close: "bg-emerald/20 text-emerald-200 border border-emerald/40",
  closed: "bg-border text-muted",
};

export default async function FighterTicketsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/portal/sign-in");

  const tickets = await prisma.supportTicket.findMany({
    where: { userId: Number(session.user.id) },
    orderBy: { lastMessageAt: "desc" },
    include: { _count: { select: { messages: true } } },
  });

  return (
    <>
      <PageHeader eyebrow="Portal" title="Support tickets">
        Your conversations with the W.U.C.O team.
      </PageHeader>
      <Container className="py-10">
        <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
          <Link
            href="/portal"
            className="text-xs text-gold font-display tracking-wider"
          >
            ← Back to dashboard
          </Link>
          <p className="text-xs text-muted">
            Open a new ticket from the user menu → Get support.
          </p>
        </div>
        {tickets.length === 0 ? (
          <EmptyState
            title="No tickets yet."
            description="Use the user menu in the header to open one."
          />
        ) : (
          <ul className="space-y-2">
            {tickets.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/portal/tickets/${t.id}`}
                  className="block bg-surface border border-border rounded-lg px-4 py-3 hover:border-gold"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-[10px] tracking-wider text-gold uppercase">
                      {TICKET_CATEGORY_LABEL[t.category as TicketCategory] ??
                        t.category}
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
                    #{t.id} · {t._count.messages} message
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
