import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";
import { CookieSettingsButton } from "@/components/site/cookie-consent";

export default function PrivacyPage() {
  return (
    <>
      <PageHeader eyebrow="Legal" title="Privacy">
        How W.U.C.O Ireland handles your data.
      </PageHeader>
      <Container className="py-10 max-w-3xl">
        <div className="bg-surface border border-border p-6 md:p-8 text-sm text-muted space-y-3">
          <p>This is a design preview — the final privacy policy will be published before launch.</p>
          <p>Data we store: fighter applications (name, email, class, martial art, country, record), gym enquiries, class bookings. Apart from the optional analytics described below, we never share your data with third parties.</p>
        </div>
        <section
          id="cookies"
          className="scroll-mt-24 mt-6 bg-surface border border-border p-6 md:p-8 text-sm text-muted space-y-3"
        >
          <h2 className="font-display text-xl text-white tracking-wider">Cookies</h2>
          <p>
            <strong className="text-white">Essential.</strong> Sign-in cookies
            keep you logged in to the member portal. The wuco_consent cookie
            remembers your cookie choice for six months, then we ask again.
          </p>
          <p>
            <strong className="text-white">Analytics (optional).</strong> If you
            accept, Google Analytics sets cookies whose names start with _ga,
            which last up to two years. Google receives the type of public page
            you visit, the site you came from, and technical details such as
            your browser and approximate location. We don&apos;t send it names,
            search terms, form answers, medical information or anything from the
            member portal.
          </p>
          <p>
            You can change your mind at any time. Turning analytics off deletes
            its cookies.
          </p>
          <p className="text-white underline underline-offset-4">
            <CookieSettingsButton />
          </p>
        </section>
      </Container>
    </>
  );
}
