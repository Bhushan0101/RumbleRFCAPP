"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendMail, MAIL_ADMIN, SITE_URL } from "@/lib/mail";
import {
  TICKET_CATEGORIES,
  TICKET_STATUSES,
  TICKET_CATEGORY_LABEL,
  TICKET_STATUS_LABEL,
  type TicketStatus,
} from "@/lib/tickets";

export type TicketActionState = {
  ok: boolean;
  message: string;
  ticketId?: number;
};

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

async function requireSession() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Please sign in.");
  return session.user;
}

async function saveImageIfAny(file: FormDataEntryValue | null) {
  if (!file || typeof file === "string" || file.size === 0) return null;
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error("Attachment must be JPG, PNG, WEBP or GIF.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Attachment is larger than 5 MB.");
  }
  const ext =
    file.type === "image/png"
      ? "png"
      : file.type === "image/webp"
        ? "webp"
        : file.type === "image/gif"
          ? "gif"
          : "jpg";
  const name = `ticket-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { mkdir, writeFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const dir = join(process.cwd(), "public", "uploads", "tickets");
  await mkdir(dir, { recursive: true });
  const buf = Buffer.from(await file.arrayBuffer());
  await writeFile(join(dir, name), buf);
  return `/uploads/tickets/${name}`;
}

async function notifyAdmins(
  subject: string,
  body: string,
  category: "support_ticket_opened" | "support_ticket_reply" | "support_ticket_status",
) {
  await sendMail({
    to: MAIL_ADMIN,
    subject,
    body,
    category,
  });
}

async function notifyFighter(
  to: string,
  subject: string,
  body: string,
  category: "support_ticket_reply" | "support_ticket_status",
) {
  await sendMail({ to, subject, body, category });
}

// ---------- Create ticket ---------------------------------------------------
const createSchema = z.object({
  category: z.enum(TICKET_CATEGORIES),
  subject: z.string().min(1, "Please add a subject.").max(200),
  body: z.string().min(1, "Please add a message.").max(4000),
});

export async function createTicket(
  _prev: TicketActionState,
  formData: FormData,
): Promise<TicketActionState> {
  const user = await requireSession();
  const parsed = createSchema.safeParse({
    category: formData.get("category"),
    subject: formData.get("subject"),
    body: formData.get("body"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Please check the form and try again.",
    };
  }

  let imageUrl: string | null;
  try {
    imageUrl = await saveImageIfAny(formData.get("attachment"));
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }

  const ticket = await prisma.supportTicket.create({
    data: {
      userId: Number(user.id),
      category: parsed.data.category,
      subject: parsed.data.subject,
      status: "open",
      messages: {
        create: {
          authorId: Number(user.id),
          body: parsed.data.body,
          imageUrl,
          kind: "message",
        },
      },
    },
  });

  await notifyAdmins(
    `New support ticket #${ticket.id} — ${TICKET_CATEGORY_LABEL[parsed.data.category]}: ${parsed.data.subject}`,
    `From: ${user.name} <${user.email}>\nCategory: ${TICKET_CATEGORY_LABEL[parsed.data.category]}\n\n${parsed.data.body}\n\nReview: ${SITE_URL}/portal/admin/tickets/${ticket.id}`,
    "support_ticket_opened",
  );

  revalidatePath("/portal/admin/tickets");
  revalidatePath("/portal/tickets");
  redirect(`/portal/tickets/${ticket.id}`);
}

// ---------- Reply to ticket -------------------------------------------------
const replySchema = z.object({
  ticket_id: z.coerce.number().int().positive(),
  body: z.string().min(1, "Please add a message.").max(4000),
});

export async function replyToTicket(
  _prev: TicketActionState,
  formData: FormData,
): Promise<TicketActionState> {
  const user = await requireSession();
  const parsed = replySchema.safeParse({
    ticket_id: formData.get("ticket_id"),
    body: formData.get("body"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Please check the form and try again.",
    };
  }
  const ticket = await prisma.supportTicket.findUnique({
    where: { id: parsed.data.ticket_id },
    include: { user: true },
  });
  if (!ticket) return { ok: false, message: "Ticket not found." };

  const isAdmin = user.role === "admin";
  const isOwner = ticket.userId === Number(user.id);
  if (!isAdmin && !isOwner) {
    return { ok: false, message: "You can only reply to your own tickets." };
  }

  let imageUrl: string | null;
  try {
    imageUrl = await saveImageIfAny(formData.get("attachment"));
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }

  const now = new Date();
  await prisma.$transaction([
    prisma.supportTicketMessage.create({
      data: {
        ticketId: ticket.id,
        authorId: Number(user.id),
        body: parsed.data.body,
        imageUrl,
        kind: "message",
      },
    }),
    prisma.supportTicket.update({
      where: { id: ticket.id },
      data: {
        lastMessageAt: now,
        // Admin reply on an open ticket implicitly claims it.
        ...(isAdmin && ticket.status === "open"
          ? {
              status: "processing",
              assignedAdminId: Number(user.id),
            }
          : {}),
      },
    }),
  ]);

  if (isAdmin) {
    await notifyFighter(
      ticket.user.email,
      `W.U.C.O support — reply on ticket #${ticket.id}: ${ticket.subject}`,
      `${user.name} replied to your support ticket.\n\n${parsed.data.body}\n\nView and reply: ${SITE_URL}/portal/tickets/${ticket.id}`,
      "support_ticket_reply",
    );
  } else {
    await notifyAdmins(
      `Reply on ticket #${ticket.id}: ${ticket.subject}`,
      `From: ${user.name} <${user.email}>\n\n${parsed.data.body}\n\nOpen: ${SITE_URL}/portal/admin/tickets/${ticket.id}`,
      "support_ticket_reply",
    );
  }

  revalidatePath(`/portal/tickets/${ticket.id}`);
  revalidatePath(`/portal/admin/tickets/${ticket.id}`);
  revalidatePath("/portal/admin/tickets");
  revalidatePath("/portal/tickets");
  return { ok: true, message: "Reply posted.", ticketId: ticket.id };
}

// ---------- Change status ---------------------------------------------------
const statusSchema = z.object({
  ticket_id: z.coerce.number().int().positive(),
  status: z.enum(TICKET_STATUSES),
});

export async function updateTicketStatus(
  _prev: TicketActionState,
  formData: FormData,
): Promise<TicketActionState> {
  const user = await requireSession();
  const parsed = statusSchema.safeParse({
    ticket_id: formData.get("ticket_id"),
    status: formData.get("status"),
  });
  if (!parsed.success) {
    return { ok: false, message: "Invalid status change." };
  }
  const ticket = await prisma.supportTicket.findUnique({
    where: { id: parsed.data.ticket_id },
    include: { user: true },
  });
  if (!ticket) return { ok: false, message: "Ticket not found." };

  const isAdmin = user.role === "admin";
  const isOwner = ticket.userId === Number(user.id);
  if (!isAdmin && !isOwner) {
    return { ok: false, message: "Not allowed." };
  }

  // Fighters can only move between open and closed (close their own ticket or
  // reopen it). Admins can set any of open/processing/closed.
  const next = parsed.data.status as TicketStatus;
  if (!isAdmin && next === "processing") {
    return {
      ok: false,
      message: "Only an admin can mark a ticket as processing.",
    };
  }

  if (ticket.status === next) {
    return { ok: true, message: "No change — already in that state." };
  }

  const now = new Date();
  const fromLabel = TICKET_STATUS_LABEL[ticket.status as TicketStatus] ?? ticket.status;
  const toLabel = TICKET_STATUS_LABEL[next];
  await prisma.$transaction([
    prisma.supportTicket.update({
      where: { id: ticket.id },
      data: {
        status: next,
        lastMessageAt: now,
        closedAt: next === "closed" ? now : null,
        ...(isAdmin && next === "processing"
          ? { assignedAdminId: Number(user.id) }
          : {}),
      },
    }),
    prisma.supportTicketMessage.create({
      data: {
        ticketId: ticket.id,
        authorId: Number(user.id),
        body: `${user.name} changed status: ${fromLabel} → ${toLabel}`,
        kind: "status_change",
      },
    }),
  ]);

  const subject = `Ticket #${ticket.id} — status changed to ${toLabel}`;
  if (isAdmin) {
    await notifyFighter(
      ticket.user.email,
      subject,
      `Your ticket "${ticket.subject}" is now ${toLabel}.\n\nView: ${SITE_URL}/portal/tickets/${ticket.id}`,
      "support_ticket_status",
    );
  } else {
    await notifyAdmins(
      `${subject} by ${user.name}`,
      `${user.name} <${user.email}> changed ticket #${ticket.id} ("${ticket.subject}") to ${toLabel}.\n\nOpen: ${SITE_URL}/portal/admin/tickets/${ticket.id}`,
      "support_ticket_status",
    );
  }

  revalidatePath(`/portal/tickets/${ticket.id}`);
  revalidatePath(`/portal/admin/tickets/${ticket.id}`);
  revalidatePath("/portal/admin/tickets");
  revalidatePath("/portal/tickets");
  return { ok: true, message: `Ticket is now ${toLabel}.`, ticketId: ticket.id };
}
