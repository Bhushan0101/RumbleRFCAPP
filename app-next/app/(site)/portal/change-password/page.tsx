import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { ChangePasswordForm } from "@/components/forms/change-password-form";

export const metadata = { title: "Change password" };

export default async function ChangePasswordPage() {
  const session = await auth();
  if (!session?.user) redirect("/portal/sign-in");

  return (
    <>
      <PageHeader eyebrow="Account" title="Change password">
        Update the password on your W.U.C.O account.
      </PageHeader>
      <Container className="py-10 space-y-6">
        <Link
          href="/portal"
          className="text-xs text-muted hover:text-white underline inline-block"
        >
          ← Portal
        </Link>
        <ChangePasswordForm />
        <p className="text-xs text-muted max-w-lg">
          After saving, you can keep using the site in this browser. On other
          devices you&rsquo;ll be signed out and need to sign back in with the
          new password.
        </p>
      </Container>
    </>
  );
}
