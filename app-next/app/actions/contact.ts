"use server";

import { z } from "zod";
import { sendMail, MAIL_INFO } from "@/lib/mail";

const contactSchema = z.object({
  name: z.string().min(1, "Enter your name.").max(120),
  email: z.string().email("Enter a valid email.").max(254),
  // Honeypot — real users leave this empty.
  website: z.string().max(0).optional().default(""),
  message: z.string().min(10, "Tell us a little more.").max(4000),
});

export type ContactState = { ok: boolean; message: string };

export async function submitContactForm(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const first =
      parsed.error.flatten().fieldErrors.message?.[0] ||
      parsed.error.flatten().fieldErrors.email?.[0] ||
      parsed.error.flatten().fieldErrors.name?.[0] ||
      "Please correct the form.";
    return { ok: false, message: first };
  }
  const d = parsed.data;
  // Silently drop honeypot hits — never reveal the trap.
  if (d.website) return { ok: true, message: "Thanks — we'll be in touch." };

  await sendMail({
    to: MAIL_INFO,
    subject: `WUCO contact form: ${d.name}`,
    body:
      `From: ${d.name} <${d.email}>\n\n` +
      `${d.message}\n\n` +
      `— Sent from the wucoireland.ie contact form.`,
    category: "contact_form",
  });

  return {
    ok: true,
    message: "Thanks — your message is on its way. We'll reply to the email you gave us.",
  };
}
