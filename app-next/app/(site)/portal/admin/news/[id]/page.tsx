import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { NewsPostForm } from "@/components/forms/news-post-form";
import { NewsPhotosEditor } from "@/components/forms/news-photos-editor";

export const metadata = { title: "Admin · Edit post" };

type Params = Promise<{ id: string }>;

export default async function EditNewsPostPage({ params }: { params: Params }) {
  const session = await auth();
  if (session?.user?.role !== "admin") redirect("/portal");

  const { id } = await params;
  const post = await prisma.newsPost.findUnique({
    where: { id: Number(id) },
    include: {
      photos: { orderBy: { displayOrder: "asc" } },
    },
  });
  if (!post) notFound();

  return (
    <>
      <PageHeader eyebrow="Admin" title="Edit news post">
        {post.title}
      </PageHeader>
      <Container className="py-10 space-y-6">
        <Link
          href="/portal/admin/news"
          className="text-xs text-muted hover:text-white underline inline-block"
        >
          ← All posts
        </Link>
        <NewsPostForm
          mode="edit"
          initial={{
            id: post.id,
            title: post.title,
            summary: post.summary,
            body: post.body,
            publishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
          }}
        />
        <NewsPhotosEditor
          postId={post.id}
          photos={post.photos.map((p) => ({
            id: p.id,
            url: p.url,
            displayOrder: p.displayOrder,
          }))}
        />
      </Container>
    </>
  );
}
