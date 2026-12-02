"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export type AdminGymUpdateState = { ok: boolean; message: string };

const gymUpdateSchema = z.object({
  gym_id: z.coerce.number().int().positive(),
  name: z.string().min(1).max(200),
  slug: z.string().max(80).optional().default(""),
  city: z.string().max(120).optional().default(""),
  county: z.string().max(120).optional().default(""),
  addressLine1: z.string().max(240).optional().default(""),
  eircode: z.string().max(20).optional().default(""),
  phone: z.string().max(60).optional().default(""),
  website: z.string().max(240).optional().default(""),
  contactEmail: z.string().max(240).optional().default(""),
  revolutHandle: z.string().max(60).optional().default(""),
  disciplines: z.string().max(240).optional().default(""),
  about: z.string().max(4000).optional().default(""),
  logoUrl: z.string().max(500).optional().default(""),
  heroUrl: z.string().max(500).optional().default(""),
});

export async function adminUpdateGym(
  _prev: AdminGymUpdateState,
  formData: FormData,
): Promise<AdminGymUpdateState> {
  const session = await auth();
  if (session?.user?.role !== "admin") {
    return { ok: false, message: "Forbidden." };
  }
  const parsed = gymUpdateSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: "Please check the fields and try again." };
  }
  const d = parsed.data;
  const slug = d.slug.trim() || null;
  try {
    await prisma.gym.update({
      where: { id: d.gym_id },
      data: {
        name: d.name.trim(),
        slug,
        city: d.city.trim(),
        county: d.county.trim(),
        addressLine1: d.addressLine1.trim(),
        eircode: d.eircode.trim(),
        phone: d.phone.trim(),
        website: d.website.trim(),
        contactEmail: d.contactEmail.trim(),
        revolutHandle: d.revolutHandle.trim(),
        disciplines: d.disciplines.trim(),
        about: d.about.trim(),
        logoUrl: d.logoUrl.trim() || null,
        heroUrl: d.heroUrl.trim() || null,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return { ok: false, message: `Could not save: ${msg}` };
  }
  revalidatePath("/portal/admin/clubs");
  revalidatePath("/clubs");
  if (slug) revalidatePath(`/clubs/${slug}`);
  return { ok: true, message: "Club updated." };
}
