import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { closeGym } from "@/app/actions/admin";
import { EditClubModalButton } from "./edit-modal";

export const metadata = { title: "Admin · Manage clubs" };

export default async function AdminClubsPage() {
  const session = await auth();
  if (session?.user?.role !== "admin") redirect("/portal/sign-in");

  const clubs = await prisma.gym.findMany({
    where: { status: "active" },
    include: {
      closures: {
        where: { status: "pending" },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      _count: { select: { fighters: true, classes: true, photos: true } },
    },
    orderBy: { name: "asc" },
  });

  return (
    <>
      <PageHeader eyebrow="Administrator" title="Manage clubs">
        Edit any affiliated club&apos;s page. Timetable image, class list and
        pricing stay in the coach editor on <code>/portal/club</code>.
      </PageHeader>
      <Container className="py-10">
        <div className="flex justify-between items-center mb-6">
          <Link href="/portal" className="text-xs text-gold font-display tracking-wider">
            ← Back to portal
          </Link>
          <Link
            href="/portal/admin/gyms"
            className="text-xs text-gold font-display tracking-wider"
          >
            Gym enquiries →
          </Link>
        </div>

        {clubs.length === 0 ? (
          <EmptyState
            title="No active clubs yet."
            description="Approve a gym enquiry to create a coach account and activate a club."
          />
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {clubs.map((g) => {
              const pending = g.closures[0];
              return (
                <li
                  key={g.id}
                  className="bg-surface border border-border rounded-xl p-5 space-y-3"
                >
                  <div className="flex items-start gap-4">
                    {g.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={g.logoUrl}
                        alt=""
                        className="w-14 h-14 object-contain border border-border rounded bg-black/40 p-1 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 bg-black/40 border border-border rounded flex items-center justify-center text-[10px] text-muted shrink-0">
                        no logo
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-display text-lg text-white tracking-wider truncate">
                        {g.name}
                      </h3>
                      <p className="text-xs text-muted mt-0.5">
                        {[g.city, g.county].filter(Boolean).join(" · ") || "No location set"}
                      </p>
                      <p className="text-[10px] text-muted mt-1">
                        {g._count.fighters} fighter{g._count.fighters === 1 ? "" : "s"}
                        {" · "}
                        {g._count.classes} class{g._count.classes === 1 ? "" : "es"}
                        {" · "}
                        {g._count.photos} photo{g._count.photos === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>

                  {pending && (
                    <p className="text-xs text-white/80 border-l-2 border-orange-500 pl-3 whitespace-pre-wrap">
                      <span className="block text-[10px] font-display tracking-wider text-orange-200 uppercase mb-1">
                        Withdrawal requested
                      </span>
                      {pending.reason || "(no reason given)"}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-2">
                    <EditClubModalButton
                      gym={{
                        id: g.id,
                        name: g.name,
                        slug: g.slug,
                        city: g.city,
                        county: g.county,
                        addressLine1: g.addressLine1,
                        eircode: g.eircode,
                        phone: g.phone,
                        website: g.website,
                        contactEmail: g.contactEmail,
                        revolutHandle: g.revolutHandle,
                        disciplines: g.disciplines,
                        about: g.about,
                        logoUrl: g.logoUrl,
                        heroUrl: g.heroUrl,
                      }}
                    />
                    {g.slug && (
                      <Link
                        href={`/clubs/${g.slug}`}
                        target="_blank"
                        className="border border-border text-white px-3 py-1.5 font-display text-xs tracking-wider hover:border-gold rounded"
                      >
                        Public page ↗
                      </Link>
                    )}
                    <CloseGymForm gymId={g.id} closureRequestId={pending?.id ?? null} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Container>
    </>
  );
}

function CloseGymForm({
  gymId,
  closureRequestId,
}: {
  gymId: number;
  closureRequestId: number | null;
}) {
  return (
    <details className="relative">
      <summary className="cursor-pointer inline-block border border-red-500 text-red-200 px-3 py-1.5 font-display text-xs tracking-wider hover:bg-red-500 hover:text-white rounded">
        {closureRequestId ? "Process withdrawal" : "Close club"}
      </summary>
      <form action={closeGym} className="mt-3 space-y-2 max-w-xl">
        <input type="hidden" name="gym_id" value={gymId} />
        {closureRequestId && (
          <input type="hidden" name="closure_request_id" value={closureRequestId} />
        )}
        <p className="text-xs text-muted">
          This unpublishes the club, unlinks every affiliated fighter, and
          emails the club owner. Cannot be undone from the UI.
        </p>
        <label className="flex items-start gap-2 text-xs text-red-200">
          <input
            type="checkbox"
            name="delete_owner_login"
            value="1"
            defaultChecked
            className="accent-red-500 mt-0.5"
          />
          <span>Also remove the club owner&apos;s login.</span>
        </label>
        <label className="block">
          <span className="font-display text-[10px] tracking-wider text-red-200 uppercase block mb-1">
            Note to the club (optional)
          </span>
          <textarea
            name="note"
            rows={2}
            maxLength={1000}
            className="w-full px-3 py-2.5 bg-bg border border-border text-white text-sm rounded"
          />
        </label>
        <button className="bg-red-500 text-white px-4 py-2 font-display text-xs tracking-wider hover:bg-red-600 rounded">
          Confirm — close club
        </button>
      </form>
    </details>
  );
}
