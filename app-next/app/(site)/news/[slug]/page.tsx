import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { slug } = await params;
  const post = await prisma.newsPost.findUnique({ where: { slug } });
  if (!post || !post.publishedAt) return { title: "Not found" };
  return {
    title: post.title,
    description: post.summary || undefined,
    openGraph: { title: post.title, description: post.summary || undefined },
  };
}

export default async function NewsPostPage({ params }: { params: Params }) {
  const { slug } = await params;
  const post = await prisma.newsPost.findUnique({
    where: { slug },
    include: {
      author: true,
      photos: { orderBy: { displayOrder: "asc" } },
    },
  });
  if (!post || !post.publishedAt) notFound();

  // Prefer uploaded photos; fall back to legacy coverUrl for posts created
  // before the gallery feature existed.
  const heroUrl = post.photos[0]?.url || post.coverUrl;
  const galleryPhotos = post.photos.slice(1);

  return (
    <>
      <PageHeader eyebrow="News" title={post.title}>
        {post.publishedAt.toISOString().slice(0, 10)}
        {post.author?.name && ` · ${post.author.name}`}
      </PageHeader>
      <Container className="py-10 max-w-3xl">
        <Link
          href="/news"
          className="text-xs text-gold font-display tracking-wider mb-6 inline-block"
        >
          ← All news
        </Link>
        {heroUrl &&
          (post.photos.length > 0 ? (
            <Image
              src={heroUrl}
              alt=""
              width={1600}
              height={900}
              className="w-full aspect-[16/9] object-cover rounded-2xl mb-6 border border-border"
              priority
            />
          ) : (
            // Legacy external coverUrl — keep <img> so arbitrary hosts work
            // without a next.config remotePatterns entry.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={heroUrl}
              alt=""
              className="w-full aspect-[16/9] object-cover rounded-2xl mb-6 border border-border"
            />
          ))}
        {post.summary && (
          <p className="text-lg text-muted border-l-2 border-gold pl-4 mb-6">
            {post.summary}
          </p>
        )}
        <article className="prose prose-invert text-white whitespace-pre-wrap leading-relaxed">
          {post.body}
        </article>
        {galleryPhotos.length > 0 && (
          <section className="mt-10">
            <h2 className="font-display text-sm text-gold tracking-[0.3em] uppercase mb-4">
              Gallery
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {galleryPhotos.map((p) => (
                <a
                  key={p.id}
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block overflow-hidden rounded-lg border border-border hover:border-gold"
                >
                  <Image
                    src={p.url}
                    alt=""
                    width={800}
                    height={800}
                    className="w-full aspect-square object-cover"
                  />
                </a>
              ))}
            </div>
          </section>
        )}
      </Container>
    </>
  );
}
