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
import { classUsesSplitRecord, martialArtName } from "@/lib/martial-arts";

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
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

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
    throw new Error("Attachment is larger than 10 MB.");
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
  const { uploadsDirFor, uploadsPublicUrl } = await import("@/lib/upload-dir");
  const { join } = await import("node:path");
  const dir = uploadsDirFor("tickets");
  await mkdir(dir, { recursive: true });
  const buf = Buffer.from(await file.arrayBuffer());
  await writeFile(join(dir, name), buf);
  return uploadsPublicUrl("tickets", name);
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

// ---------- Professional-record request -----------------------------------
// This is intentionally a ticket, not a direct profile edit: an administrator
// verifies a submitted professional record before it is published.
const professionalRecordSchema = z.object({
  martial_art: z.string().min(1).max(60),
  pro_wins: z.coerce.number().int().min(0).max(999),
  pro_losses: z.coerce.number().int().min(0).max(999),
  pro_draws: z.coerce.number().int().min(0).max(999),
});

export async function createProfessionalRecordTicket(
  _prev: TicketActionState,
  formData: FormData,
): Promise<TicketActionState> {
  const user = await requireSession();
  const parsed = professionalRecordSchema.safeParse({
    martial_art: formData.get("martial_art"),
    pro_wins: formData.get("pro_wins"),
    pro_losses: formData.get("pro_losses"),
    pro_draws: formData.get("pro_draws"),
  });
  if (!parsed.success) {
    return { ok: false, message: "Enter a valid professional W–L–D record." };
  }
  const recordTotal = parsed.data.pro_wins + parsed.data.pro_losses + parsed.data.pro_draws;
  if (recordTotal === 0) {
    return { ok: false, message: "Enter at least one professional result to submit a request." };
  }

  const profile = await prisma.fighterProfile.findUnique({
    where: { userId: Number(user.id) },
    include: { athlete: { include: { disciplines: true } } },
  });
  const discipline = profile?.athlete.disciplines.find(
    (row) =>
      row.martialArt === parsed.data.martial_art &&
      classUsesSplitRecord(row.classCode) &&
      row.wins + row.losses + row.draws > 0 &&
      row.proWins + row.proLosses + row.proDraws === 0,
  );
  if (!discipline) {
    return { ok: false, message: "This professional-record request is no longer available for that discipline." };
  }

  const subject = `Professional record update — ${martialArtName(discipline.martialArt)}`;
  const existing = await prisma.supportTicket.findFirst({
    where: {
      userId: Number(user.id),
      category: "record_update",
      subject,
      status: { in: ["open", "processing", "pending_close"] },
    },
    orderBy: { lastMessageAt: "desc" },
  });
  if (existing) redirect(`/portal/tickets/${existing.id}`);

  const body = [
    "Professional record update request",
    `Discipline: ${martialArtName(discipline.martialArt)}`,
    `Class: ${discipline.classCode}`,
    `Submitted professional record (W-L-D): ${parsed.data.pro_wins}-${parsed.data.pro_losses}-${parsed.data.pro_draws}`,
    `Current amateur record (W-L-D): ${discipline.wins}-${discipline.losses}-${discipline.draws}`,
    "Please review and update my professional record.",
  ].join("\n");
  const ticket = await prisma.supportTicket.create({
    data: {
      userId: Number(user.id),
      category: "record_update",
      subject,
      status: "open",
      messages: {
        create: { authorId: Number(user.id), body, kind: "message" },
      },
    },
  });
  await notifyAdmins(
    `Professional record update request #${ticket.id} — ${user.name}`,
    `From: ${user.name} <${user.email}>\n\n${body}\n\nReview: ${SITE_URL}/portal/admin/tickets/${ticket.id}`,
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

  const requested = parsed.data.status as TicketStatus;
  const currentStatus = ticket.status as TicketStatus;

  // Admin cannot jump a ticket straight to "closed" — must go via
  // pending_close so the fighter confirms. The dropdown offers "closed" as
  // the user-friendly option; we coerce it here.
  let next: TicketStatus = requested;
  if (isAdmin && requested === "closed" && currentStatus !== "pending_close") {
    next = "pending_close";
  }

  // Fighter permissions:
  //   - cannot set 'processing' (admin-only)
  //   - cannot set 'pending_close' directly (admin triggers that)
  //   - from pending_close → can set 'closed' (confirm) or 'open' (reopen)
  //   - from any other state → can set 'closed' (self-close) or 'open'
  if (!isAdmin) {
    if (requested === "processing" || requested === "pending_close") {
      return {
        ok: false,
        message: "This status can only be set by a W.U.C.O admin.",
      };
    }
  }

  if (currentStatus === next) {
    return { ok: true, message: "No change — already in that state." };
  }

  const now = new Date();
  const fromLabel = TICKET_STATUS_LABEL[currentStatus] ?? currentStatus;
  const toLabel = TICKET_STATUS_LABEL[next];

  // Build the trail body. Make the two-step close readable.
  const actorLabel = isAdmin ? `${user.name} (W.U.C.O)` : user.name;
  let trailBody: string;
  if (next === "pending_close") {
    trailBody = `${actorLabel} marked this ticket as resolved and is waiting for ${ticket.user.name} to confirm the close.`;
  } else if (next === "closed" && currentStatus === "pending_close") {
    trailBody = `${actorLabel} confirmed the close. Ticket closed.`;
  } else if (next === "open" && currentStatus === "pending_close") {
    trailBody = `${actorLabel} reopened the ticket (did not confirm close).`;
  } else if (next === "open" && currentStatus === "closed") {
    trailBody = `${actorLabel} reopened the ticket.`;
  } else {
    trailBody = `${actorLabel} changed status: ${fromLabel} → ${toLabel}`;
  }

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
        body: trailBody,
        kind: "status_change",
      },
    }),
  ]);

  // In-app notification to the fighter on admin-initiated status changes so
  // the bell pops — body matches the trail text above.
  if (isAdmin && !isOwner) {
    await prisma.notification.create({
      data: {
        userId: ticket.userId,
        kind: "support_ticket_status",
        title: `Ticket #${ticket.id} — ${toLabel}`,
        body: trailBody,
        link: `/portal/tickets/${ticket.id}`,
      },
    });
  }

  const subject = `Ticket #${ticket.id} — status changed to ${toLabel}`;
  if (isAdmin) {
    await notifyFighter(
      ticket.user.email,
      subject,
      `${trailBody}\n\nView: ${SITE_URL}/portal/tickets/${ticket.id}`,
      "support_ticket_status",
    );
  } else {
    await notifyAdmins(
      `${subject} by ${user.name}`,
      `${trailBody}\n\nOpen: ${SITE_URL}/portal/admin/tickets/${ticket.id}`,
      "support_ticket_status",
    );
  }

  revalidatePath(`/portal/tickets/${ticket.id}`);
  revalidatePath(`/portal/admin/tickets/${ticket.id}`);
  revalidatePath("/portal/admin/tickets");
  revalidatePath("/portal/tickets");
  return { ok: true, message: `Ticket is now ${toLabel}.`, ticketId: ticket.id };
}
