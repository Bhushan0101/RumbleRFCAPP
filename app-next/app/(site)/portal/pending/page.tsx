import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { signOutAction } from "@/app/actions/auth";
import { Clock, CheckCircle2, XCircle, LifeBuoy } from "lucide-react";
import { PendingApplicationEditForm } from "@/components/forms/pending-application-edit-form";

export const metadata = { title: "Application status" };

export default async function PendingApprovalPage() {
  const session = await auth();
  if (!session?.user) redirect("/portal/sign-in");

  // Non-fighter roles don't belong here.
  if (session.user.role === "admin") redirect("/portal");
  if (session.user.role === "ranking_admin") redirect("/portal/ranking");
  if (session.user.role === "gym" || session.user.role === "coach") {
    redirect("/portal/club");
  }

  const profile = await prisma.fighterProfile.findFirst({
    where: { userId: Number(session.user.id) },
    include: { athlete: { include: { disciplines: true } } },
  });

  const gyms = profile?.approvalStatus === "pending_approval"
    ? await prisma.gym.findMany({ where: { status: "active" }, select: { id: true, name: true, city: true }, orderBy: { name: "asc" } })
    : [];
  const pendingGymRequest = profile?.approvalStatus === "pending_approval"
    ? await prisma.gymJoinRequest.findFirst({
      where: { userId: Number(session.user.id), status: "pending" },
      select: { gymId: true },
      orderBy: { createdAt: "desc" },
    })
    : null;

  // Approved fighters belong on the dashboard.
  if (profile?.approvalStatus === "approved") redirect("/portal");

  const status = profile?.approvalStatus ?? "no_profile";
  const name = session.user.name ?? "fighter";

  return (
    <>
      <PageHeader eyebrow="Your W.U.C.O application" title={`Hi, ${name}`}>
        Welcome back. Your account exists — access to the fighter portal
        opens once your application is approved.
      </PageHeader>
      <Container className="py-10 space-y-6">
        {status === "pending_approval" && (
          <section className="bg-surface border border-gold rounded-2xl p-6">
            <div className="flex items-start gap-4">
              <Clock className="size-8 text-gold shrink-0 mt-1" />
              <div>
                <h2 className="font-display text-xl text-white tracking-wider">
                  Awaiting W.U.C.O approval
                </h2>
                <p className="text-sm text-muted mt-2">
                  Your application has been received and is in the admin
                  review queue. You&apos;ll receive an email once the
                  decision is made. You can still correct your application below.
                </p>
              </div>
            </div>
          </section>
        )}

        {status === "pending_approval" && profile?.athlete && (
          <section>
            <h2 className="font-display text-xl text-white tracking-wider mb-3">Edit application</h2>
            <PendingApplicationEditForm
              athlete={{
                name: profile.athlete.name,
                gender: profile.athlete.gender,
                division: profile.athlete.division,
                customWeight: profile.athlete.customWeight,
                country: profile.athlete.country,
                dateOfBirth: profile.athlete.dateOfBirth,
                pendingGymName: profile.athlete.pendingGymName,
                disciplines: profile.athlete.disciplines,
              }}
              initialGymChoice={profile.athlete.pendingGymName ? "new" : pendingGymRequest ? String(pendingGymRequest.gymId) : ""}
              gyms={gyms}
            />
          </section>
        )}

        {status === "rejected" && (
          <section className="bg-surface border border-red-500 rounded-2xl p-6">
            <div className="flex items-start gap-4">
              <XCircle className="size-8 text-red-400 shrink-0 mt-1" />
              <div className="flex-1">
                <h2 className="font-display text-xl text-white tracking-wider">
                  Application not approved
                </h2>
                <p className="text-sm text-muted mt-2">
                  A W.U.C.O admin has reviewed your application and was
                  unable to approve it at this time.
                </p>
                {profile?.reviewNote && (
                  <div className="mt-4 p-3 rounded-lg bg-black/30 border border-border text-xs text-white/85 whitespace-pre-wrap">
                    <span className="block text-[10px] uppercase tracking-wider text-red-200 mb-1">
                      Admin note
                    </span>
                    {profile.reviewNote}
                  </div>
                )}
                <p className="text-sm text-muted mt-3">
                  If you believe this was in error, open a support ticket
                  below and the admin team will review the decision.
                </p>
              </div>
            </div>
          </section>
        )}

        {status === "no_profile" && (
          <section className="bg-surface border border-border rounded-2xl p-6">
            <div className="flex items-start gap-4">
              <CheckCircle2 className="size-8 text-gold shrink-0 mt-1" />
              <div>
                <h2 className="font-display text-xl text-white tracking-wider">
                  No fighter profile linked
                </h2>
                <p className="text-sm text-muted mt-2">
                  Your account doesn&apos;t have a fighter application
                  attached yet. Finish your W.U.C.O registration to get
                  into the queue.
                </p>
                <Link
                  href="/register"
                  className="inline-block mt-4 bg-gold text-bg px-4 py-2 font-display text-xs tracking-wider hover:bg-gold-hi rounded-full"
                >
                  START REGISTRATION →
                </Link>
              </div>
            </div>
          </section>
        )}

        <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Link
            href="/portal/tickets"
            className="block bg-surface border border-border hover:border-gold rounded-2xl p-5 transition-colors"
          >
            <LifeBuoy className="size-5 text-gold" />
            <h3 className="font-display text-base text-white tracking-wider mt-3">
              Open a support ticket
            </h3>
            <p className="text-xs text-muted mt-1">
              Questions about your application? Reach the admin team here.
            </p>
            <span className="text-gold text-xs font-display tracking-wider mt-2 inline-block">
              OPEN →
            </span>
          </Link>
          <Link
            href="/rankings"
            className="block bg-surface border border-border hover:border-gold rounded-2xl p-5 transition-colors"
          >
            <h3 className="font-display text-base text-white tracking-wider">
              Explore while you wait
            </h3>
            <p className="text-xs text-muted mt-1">
              Browse national rankings, upcoming events and affiliated clubs.
            </p>
            <span className="text-gold text-xs font-display tracking-wider mt-2 inline-block">
              NATIONAL RANKINGS →
            </span>
          </Link>
        </section>

        <form action={signOutAction} className="pt-4 border-t border-border">
          <button className="text-xs text-muted hover:text-white underline">
            Sign out
          </button>
        </form>
      </Container>
    </>
  );
}
