"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function requireAdmin() {
  const session = await auth();
  if (session?.user?.role !== "admin") throw new Error("Forbidden");
  return session.user;
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "post";
}

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_PHOTOS_PER_POST = 10;

const newsSchema = z.object({
  title: z.string().min(1).max(200),
  summary: z.string().max(400).optional().default(""),
  body: z.string().min(1).max(50000),
  publish: z.enum(["draft", "published"]).default("draft"),
});

export type NewsState = { ok: boolean; message: string; postId?: number };

export async function createNewsPost(
  _prev: NewsState,
  formData: FormData,
): Promise<NewsState> {
  let adminUser;
  try {
    adminUser = await requireAdmin();
  } catch {
    return { ok: false, message: "Admin access required." };
  }
  const parsed = newsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, message: "Please add a title and body." };
  }
  const d = parsed.data;
  let slug = slugify(d.title);
  for (let i = 2; await prisma.newsPost.findUnique({ where: { slug } }); i++) {
    slug = `${slugify(d.title)}-${i}`;
  }
  const post = await prisma.newsPost.create({
    data: {
      slug,
      title: d.title,
      summary: d.summary,
      body: d.body,
      coverUrl: "",
      publishedAt: d.publish === "published" ? new Date() : null,
      authorId: adminUser.id ? Number(adminUser.id) : null,
    },
  });
  revalidatePath("/portal/admin/news");
  revalidatePath("/news");
  return {
    ok: true,
    message: d.publish === "published" ? "Published." : "Saved as draft.",
    postId: post.id,
  };
}

export async function updateNewsPost(
  _prev: NewsState,
  formData: FormData,
): Promise<NewsState> {
  try {
    await requireAdmin();
  } catch {
    return { ok: false, message: "Admin access required." };
  }
  const id = Number(formData.get("id"));
  if (!id) return { ok: false, message: "Missing post id." };
  const parsed = newsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: "Please add a title and body." };
  const d = parsed.data;
  const existing = await prisma.newsPost.findUnique({ where: { id } });
  if (!existing) return { ok: false, message: "Post not found." };
  await prisma.newsPost.update({
    where: { id },
    data: {
      title: d.title,
      summary: d.summary,
      body: d.body,
      publishedAt:
        d.publish === "published"
          ? (existing.publishedAt ?? new Date())
          : null,
    },
  });
  revalidatePath("/portal/admin/news");
  revalidatePath("/news");
  revalidatePath(`/news/${existing.slug}`);
  return { ok: true, message: "Updated." };
}

export async function deleteNewsPost(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!id) return;
  const row = await prisma.newsPost.findUnique({
    where: { id },
    include: { photos: true },
  });
  if (!row) return;

  // Best-effort file cleanup — if the write fails we still delete the rows.
  // The uploads live under uploads/news/<postId>/ so the whole dir goes.
  try {
    const { rm } = await import("node:fs/promises");
    const { uploadsDirFor } = await import("@/lib/upload-dir");
    const { join } = await import("node:path");
    await rm(join(uploadsDirFor("news"), String(id)), {
      recursive: true,
      force: true,
    });
  } catch {
    // Ignore — DB delete below is the source of truth.
  }

  await prisma.newsPost.delete({ where: { id } });
  revalidatePath("/portal/admin/news");
  revalidatePath("/news");
  revalidatePath(`/news/${row.slug}`);
}

// ---- Photos --------------------------------------------------------------

export type PhotoState = { ok: boolean; message: string };

/** Mirror the lowest-order photo onto NewsPost.coverUrl for listings/OG. */
async function syncCover(postId: number) {
  const first = await prisma.newsPhoto.findFirst({
    where: { postId },
    orderBy: { displayOrder: "asc" },
    select: { url: true },
  });
  await prisma.newsPost.update({
    where: { id: postId },
    data: { coverUrl: first?.url ?? "" },
  });
}

export async function addNewsPhotos(
  _prev: PhotoState,
  formData: FormData,
): Promise<PhotoState> {
  try {
    await requireAdmin();
  } catch {
    return { ok: false, message: "Admin access required." };
  }
  const postId = Number(formData.get("postId"));
  if (!postId) return { ok: false, message: "Missing post id." };
  const post = await prisma.newsPost.findUnique({
    where: { id: postId },
    select: { slug: true },
  });
  if (!post) return { ok: false, message: "Post not found." };

  const files = formData.getAll("photos").filter((f): f is File =>
    typeof f !== "string" && f instanceof File && f.size > 0,
  );
  if (files.length === 0) {
    return { ok: false, message: "Choose at least one image to upload." };
  }
  const existingCount = await prisma.newsPhoto.count({ where: { postId } });
  if (existingCount + files.length > MAX_PHOTOS_PER_POST) {
    return {
      ok: false,
      message: `A post can have at most ${MAX_PHOTOS_PER_POST} photos. Remove some first.`,
    };
  }
  for (const f of files) {
    if (!ALLOWED_IMAGE_TYPES.includes(f.type)) {
      return { ok: false, message: `${f.name}: must be JPG, PNG or WEBP.` };
    }
    if (f.size > MAX_IMAGE_BYTES) {
      return { ok: false, message: `${f.name}: larger than 5 MB.` };
    }
  }

  const maxOrder = await prisma.newsPhoto.aggregate({
    where: { postId },
    _max: { displayOrder: true },
  });
  let nextOrder = (maxOrder._max.displayOrder ?? -1) + 1;

  const { mkdir, writeFile } = await import("node:fs/promises");
  const { uploadsDirFor, uploadsPublicUrl } = await import("@/lib/upload-dir");
  const { join } = await import("node:path");
  const sectionDir = join(uploadsDirFor("news"), String(postId));
  await mkdir(sectionDir, { recursive: true });

  for (const f of files) {
    const ext =
      f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg";
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const buf = Buffer.from(await f.arrayBuffer());
    await writeFile(join(sectionDir, name), buf);
    const publicPath = uploadsPublicUrl("news", `${postId}/${name}`);
    await prisma.newsPhoto.create({
      data: { postId, url: publicPath, displayOrder: nextOrder++ },
    });
  }

  await syncCover(postId);
  revalidatePath(`/portal/admin/news/${postId}`);
  revalidatePath(`/news/${post.slug}`);
  revalidatePath("/news");
  return {
    ok: true,
    message: files.length === 1 ? "Photo added." : `${files.length} photos added.`,
  };
}

export async function deleteNewsPhoto(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!id) return;
  const photo = await prisma.newsPhoto.findUnique({
    where: { id },
    include: { post: { select: { slug: true, id: true } } },
  });
  if (!photo) return;

  // Best-effort file cleanup.
  try {
    const { rm } = await import("node:fs/promises");
    const { uploadsDir } = await import("@/lib/upload-dir");
    const { join } = await import("node:path");
    // photo.url looks like "/uploads/news/123/abc.jpg" — strip the "/uploads/"
    // prefix and resolve against uploadsDir().
    const rel = photo.url.replace(/^\/uploads\//, "");
    await rm(join(uploadsDir(), rel), { force: true });
  } catch {
    // Ignore — row delete below is the source of truth.
  }

  await prisma.newsPhoto.delete({ where: { id } });
  await syncCover(photo.post.id);
  revalidatePath(`/portal/admin/news/${photo.post.id}`);
  revalidatePath(`/news/${photo.post.slug}`);
  revalidatePath("/news");
}

export async function moveNewsPhoto(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const dir = String(formData.get("dir") ?? "");
  if (!id || (dir !== "up" && dir !== "down")) return;

  const photo = await prisma.newsPhoto.findUnique({
    where: { id },
    include: { post: { select: { id: true, slug: true } } },
  });
  if (!photo) return;

  // Find the neighbour in the chosen direction and swap displayOrder.
  const neighbour = await prisma.newsPhoto.findFirst({
    where: {
      postId: photo.postId,
      displayOrder:
        dir === "up"
          ? { lt: photo.displayOrder }
          : { gt: photo.displayOrder },
    },
    orderBy: { displayOrder: dir === "up" ? "desc" : "asc" },
  });
  if (!neighbour) return;

  await prisma.$transaction([
    prisma.newsPhoto.update({
      where: { id: photo.id },
      data: { displayOrder: neighbour.displayOrder },
    }),
    prisma.newsPhoto.update({
      where: { id: neighbour.id },
      data: { displayOrder: photo.displayOrder },
    }),
  ]);
  await syncCover(photo.post.id);
  revalidatePath(`/portal/admin/news/${photo.post.id}`);
  revalidatePath(`/news/${photo.post.slug}`);
  revalidatePath("/news");
}
