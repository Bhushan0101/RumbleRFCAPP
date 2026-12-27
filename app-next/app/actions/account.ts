"use server";

import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifyPassword, hashPassword } from "@/lib/password";

const schema = z
  .object({
    current_password: z.string().min(1),
    new_password: z
      .string()
      .min(12, "Use at least 12 characters.")
      .max(128)
      .refine((v) => /[A-Z]/.test(v), "Include an uppercase letter.")
      .refine((v) => /[a-z]/.test(v), "Include a lowercase letter.")
      .refine((v) => /[0-9]/.test(v), "Include a number.")
      .refine(
        (v) => /[^A-Za-z0-9]/.test(v),
        "Include a symbol (e.g. !@#$%).",
      ),
    confirm_password: z.string().min(1),
  })
  .refine((d) => d.new_password === d.confirm_password, {
    message: "New passwords don't match.",
    path: ["confirm_password"],
  });

export type ChangePasswordState = { ok: boolean; message: string };

export async function changePassword(
  _prev: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, message: "Please sign in." };

  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Please correct the form.",
    };
  }
  const d = parsed.data;

  const user = await prisma.portalUser.findUnique({
    where: { id: session.user.id },
    select: { salt: true, passwordHash: true },
  });
  if (!user) return { ok: false, message: "Account not found." };

  const currentValid = await verifyPassword(
    d.current_password,
    user.salt,
    user.passwordHash,
  );
  if (!currentValid) {
    return { ok: false, message: "Current password is incorrect." };
  }

  if (d.new_password === d.current_password) {
    return { ok: false, message: "New password must be different from current." };
  }

  const { salt, hash } = await hashPassword(d.new_password);
  await prisma.portalUser.update({
    where: { id: session.user.id },
    data: { salt, passwordHash: hash },
  });

  // Invalidate any outstanding password-reset tokens for this user.
  await prisma.passwordReset
    .deleteMany({ where: { userId: session.user.id } })
    .catch(() => null);

  return { ok: true, message: "Password updated." };
}
