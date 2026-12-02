import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { ClubTabsBar } from "@/components/site/club-tabs-bar";
import { ClubDetailsForm } from "@/components/forms/club-details-form";
import { ClubWithdrawForm } from "@/components/forms/club-withdraw-form";
import { requireClubSession } from "../_lib";

export const metadata = { title: "Club · Management" };

export default async function ClubManagePage() {
  const session = await requireClubSession();

  const gym = await prisma.gym.findFirst({
    where: { ownerId: Number(session.user.id) },
    include: {
      closures: { where: { status: "pending" }, select: { id: true } },
    },
  });
  if (!gym) redirect("/portal/club");

  return (
    <>
      <PageHeader eyebrow="Club portal" title="Club Management">
        Edit the club record that renders on your public page.
      </PageHeader>
      <Container className="py-10 space-y-6">
        <ClubTabsBar />

        <ClubDetailsForm
          gym={{
            name: gym.name,
            about: gym.about,
            city: gym.city,
            county: gym.county,
            addressLine1: gym.addressLine1,
            eircode: gym.eircode,
            phone: gym.phone,
            website: gym.website,
            contactEmail: gym.contactEmail,
            revolutHandle: gym.revolutHandle,
            disciplines: gym.disciplines,
            socialLinks: gym.socialLinks,
            logoUrl: gym.logoUrl,
            heroUrl: gym.heroUrl,
          }}
        />

        <section className="bg-surface border border-red-500/40 rounded-xl p-5">
          <h2 className="font-display text-lg text-red-200 tracking-wider mb-2">
            Danger zone
          </h2>
          <p className="text-xs text-muted mb-3">
            Request withdrawal from W.U.C.O. An admin will review and process
            the request.
          </p>
          <ClubWithdrawForm pendingAlready={gym.closures.length > 0} />
        </section>

        {gym.slug && (
          <p className="text-xs">
            <Link
              href={`/clubs/${gym.slug}`}
              target="_blank"
              className="text-gold font-display tracking-wider"
            >
              View public club page ↗
            </Link>
          </p>
        )}
      </Container>
    </>
  );
}
