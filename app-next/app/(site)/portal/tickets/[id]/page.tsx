import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { TicketThread } from "@/components/site/ticket-thread";
import {
  TicketReplyForm,
  TicketStatusControl,
} from "@/components/forms/ticket-reply-form";
import { TICKET_CATEGORY_LABEL, type TicketCategory, type TicketStatus } from "@/lib/tickets";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { id } = await params;
  return { title: `Ticket #${id}` };
}

export default async function FighterTicketDetailPage({
  params,
}: {
  params: Params;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/portal/sign-in");
  const { id } = await params;
  const ticketId = Number(id);
  if (!Number.isFinite(ticketId)) notFound();

  const ticket = await prisma.supportTicket.findUnique({
    where: { id: ticketId },
    include: {
      user: true,
      assignee: true,
      messages: {
        orderBy: { createdAt: "asc" },
        include: { author: true },
      },
    },
  });
  if (!ticket) notFound();
  if (ticket.userId !== Number(session.user.id)) notFound();

  return (
    <>
      <PageHeader
        eyebrow={`Ticket #${ticket.id} · ${
          TICKET_CATEGORY_LABEL[ticket.category as TicketCategory] ??
          ticket.category
        }`}
        title={ticket.subject}
      >
        Your conversation with the W.U.C.O team.
      </PageHeader>
      <Container className="py-10 space-y-6">
        <Link
          href="/portal/tickets"
          className="text-xs text-gold font-display tracking-wider"
        >
          ← All tickets
        </Link>
        <TicketThread
          ticket={{
            id: ticket.id,
            subject: ticket.subject,
            category: ticket.category,
            status: ticket.status,
            ownerName: ticket.user.name,
            ownerEmail: ticket.user.email,
            assigneeName: ticket.assignee?.name ?? null,
            createdAt: ticket.createdAt,
            lastMessageAt: ticket.lastMessageAt,
            messages: ticket.messages.map((m) => ({
              id: m.id,
              authorName: m.author.name,
              authorIsAdmin: m.author.role === "admin",
              isSelf: m.authorId === Number(session.user!.id),
              body: m.body,
              imageUrl: m.imageUrl,
              kind: (m.kind as "message" | "status_change") ?? "message",
              createdAt: m.createdAt,
            })),
          }}
          statusControl={
            <TicketStatusControl
              ticketId={ticket.id}
              status={ticket.status as TicketStatus}
              role="fighter"
            />
          }
        />
        <TicketReplyForm
          ticketId={ticket.id}
          disabled={ticket.status === "closed"}
        />
      </Container>
    </>
  );
}
