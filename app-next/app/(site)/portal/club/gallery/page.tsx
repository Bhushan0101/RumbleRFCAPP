import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { ClubTabsBar } from "@/components/site/club-tabs-bar";
import { ClubGalleryForm } from "@/components/forms/club-gallery-form";
import { requireClubSession } from "../_lib";

export const metadata = { title: "Club · Gallery" };

export default async function ClubGalleryPage() {
  const session = await requireClubSession();

  const gym = await prisma.gym.findFirst({
    where: { ownerId: Number(session.user.id) },
    include: { photos: { orderBy: { createdAt: "desc" } } },
  });
  if (!gym) redirect("/portal/club");

  return (
    <>
      <PageHeader eyebrow="Club portal" title="Gallery">
        Upload photos that appear in the Gallery tab of your public club page.
      </PageHeader>
      <Container className="py-10 space-y-6">
        <ClubTabsBar />

        <section className="bg-surface border border-border rounded-xl p-5">
          <ClubGalleryForm
            initialPhotos={gym.photos.map((p) => ({
              id: p.id,
              url: p.url,
              caption: p.caption,
            }))}
          />
        </section>
      </Container>
    </>
  );
}
