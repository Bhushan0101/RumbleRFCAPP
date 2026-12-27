import Image from "next/image";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/site/page-header";

export const metadata = { title: "About" };

const DISCIPLINES = [
  "Kenpo",
  "Kickboxing",
  "Karate",
  "Muay Thai",
  "Brazilian Jiu-Jitsu",
  "Japanese MMA (KUDO)",
];

const FOUNDERS = [
  "Tadhg Coleman",
  "Paul Coleman",
  "Willie Kelly",
  "Gino Fusciardi",
];

const PROMOTIONS = [
  {
    name: "Rumble Fighting Championships",
    body: "A Dublin-based promotion dedicated to showcasing the very best of Irish fighting talent. Built on grit, skill and heart, RFC provides a professional platform for homegrown athletes to prove themselves and rise through the ranks.",
  },
  {
    name: "Rumble Fighting Management",
    body: "A Dublin-based management team committed to developing and representing Ireland's top fighting talent. We work closely with our athletes to create opportunities both at home and on the global stage.",
  },
  {
    name: "Strike Lite K-1",
    body: "A Dublin-based promotion designed to showcase the next generation of Irish fighting talent. From rising local prospects to future champions, Strike Lite K-1 is where Ireland's next kickboxing stars develop.",
  },
];

const BENEFITS = [
  "Your fighters receive first pick for their place on all RFC events.",
  "All members invited to W.U.C.O events — squad trainings, light contact events and sparring days.",
  "Training opportunities with experienced fighters and coaches that represent W.U.C.O.",
  "Members can avail of W.U.C.O judging and refereeing courses.",
  "Support with insurance guidance and compliance.",
  "Freedom to visit and train within other clubs inside the organisation.",
  "Opportunities for instructor development, leadership and personal progression.",
  "Club and fighter promotion through our social media platforms.",
  "National gradings under the guidance of elite, globally respected W.U.C.O instructors.",
];

const JOIN_STEPS = [
  "Discussion with a W.U.C.O representative outlining organisation policies, values and expectations.",
  "Invitation to attend an official W.U.C.O event.",
  "Formal confirmation of membership.",
  "Annual membership fee of €200 to join the organisation.",
];

const EXPECTATIONS = [
  "Agreement to organisational standards and procedures.",
  "Commitment to event attendance and participation.",
  "Act as a positive and progressive influence on the organisation and its endeavours.",
  "W.U.C.O branding used on social media posts when referring to the organisation or its events.",
];

export default function AboutPage() {
  return (
    <>
      <PageHeader eyebrow="W.U.C.O Ireland" title="About us">
        The World United Combat Organisation (W.U.C.O) is building a single
        federation for Irish combat sports — one rulebook, one ranking, one
        passport for every verified fighter in the country.
      </PageHeader>

      <Container className="py-14 max-w-5xl space-y-14">
        {/* --- Mission + founders --- */}
        <section className="grid gap-6 md:grid-cols-2">
          <div className="bg-surface border border-border p-6">
            <h2 className="font-display text-xl text-white tracking-wider mb-3 uppercase">
              Who we are
            </h2>
            <p className="text-sm text-muted leading-relaxed">
              W.U.C.O was founded in 2021 to promote and develop martial arts
              in Ireland, through both national and international opportunities
              for homegrown talent. By working together, we nurture a community
              of clubs that bring their expertise to the forefront of combat
              sports through the W.U.C.O platform.
            </p>
          </div>
          <div className="bg-surface border border-border p-6">
            <h2 className="font-display text-xl text-white tracking-wider mb-3 uppercase">
              Founders
            </h2>
            <ul className="text-sm text-muted space-y-1.5">
              {FOUNDERS.map((f) => (
                <li key={f}>— {f}</li>
              ))}
            </ul>
            <p className="text-xs text-muted/70 mt-4">
              Established 2021.
            </p>
          </div>
        </section>

        {/* --- Disciplines --- */}
        <section>
          <h2 className="font-display text-2xl text-white tracking-wider uppercase mb-4">
            Disciplines
          </h2>
          <p className="text-sm text-muted leading-relaxed mb-5 max-w-3xl">
            W.U.C.O is represented internationally across the following
            disciplines. Our core specialisms lie in Kickboxing, Muay Thai and
            Kenpo, led by coaches with over 80 years of combined experience at
            the highest levels of training and instruction.
          </p>
          <ul className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {DISCIPLINES.map((d) => (
              <li
                key={d}
                className="bg-surface border border-gold/30 px-4 py-3 text-center font-display tracking-wider text-white uppercase text-sm"
              >
                {d}
              </li>
            ))}
          </ul>
        </section>

        {/* --- Affiliated promotions --- */}
        <section>
          <h2 className="font-display text-2xl text-white tracking-wider uppercase mb-5">
            Affiliated promotions &amp; management
          </h2>
          <div className="grid gap-5 md:grid-cols-3">
            {PROMOTIONS.map((p) => (
              <div key={p.name} className="bg-surface border border-border p-5">
                <h3 className="font-display text-base text-gold tracking-wider uppercase mb-2">
                  {p.name}
                </h3>
                <p className="text-sm text-muted leading-relaxed">{p.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* --- Benefits --- */}
        <section className="bg-surface border border-border p-6">
          <h2 className="font-display text-2xl text-white tracking-wider uppercase mb-4">
            Benefits of membership
          </h2>
          <ul className="grid gap-3 md:grid-cols-2 text-sm text-muted">
            {BENEFITS.map((b) => (
              <li key={b} className="flex gap-3">
                <span className="text-gold flex-shrink-0">—</span>
                <span className="leading-relaxed">{b}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* --- How to join + expectations --- */}
        <section className="grid gap-6 md:grid-cols-2">
          <div className="bg-surface border border-border p-6">
            <h2 className="font-display text-xl text-white tracking-wider uppercase mb-4">
              How to join
            </h2>
            <ol className="text-sm text-muted space-y-3">
              {JOIN_STEPS.map((step, i) => (
                <li key={step} className="flex gap-3">
                  <span className="font-display text-gold flex-shrink-0 w-5">
                    {i + 1}.
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="bg-surface border border-border p-6">
            <h2 className="font-display text-xl text-white tracking-wider uppercase mb-4">
              What is expected
            </h2>
            <ul className="text-sm text-muted space-y-2">
              {EXPECTATIONS.map((e) => (
                <li key={e} className="flex gap-3">
                  <span className="text-gold flex-shrink-0">—</span>
                  <span className="leading-relaxed">{e}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* --- Current members (image) --- */}
        <section>
          <h2 className="font-display text-2xl text-white tracking-wider uppercase mb-2">
            Current W.U.C.O members
          </h2>
          <p className="text-sm text-muted mb-5">
            The clubs representing W.U.C.O across Ireland.
          </p>
          <div className="bg-surface border border-border p-4 md:p-6">
            <Image
              src="/about/member-clubs.png"
              alt="Logos of current W.U.C.O member clubs"
              width={1920}
              height={1200}
              className="w-full h-auto"
              priority={false}
            />
          </div>
        </section>

        {/* --- Contact --- */}
        <section className="bg-surface border border-gold/40 p-6">
          <h2 className="font-display text-2xl text-white tracking-wider uppercase mb-4">
            Contact
          </h2>
          <p className="text-sm text-muted leading-relaxed mb-4 max-w-2xl">
            We look forward to having you on board and being part of W.U.C.O's
            future. To get in touch, please use the channels below.
          </p>
          <dl className="grid gap-3 md:grid-cols-2 text-sm">
            <div>
              <dt className="font-display text-[11px] tracking-[0.3em] text-gold uppercase mb-1">
                General enquiries
              </dt>
              <dd>
                <a
                  href="mailto:info@wucoireland.ie"
                  className="text-white hover:text-gold underline underline-offset-4"
                >
                  info@wucoireland.ie
                </a>
              </dd>
            </div>
            <div>
              <dt className="font-display text-[11px] tracking-[0.3em] text-gold uppercase mb-1">
                Tadhg Coleman (Founder)
              </dt>
              <dd>
                <a
                  href="mailto:tadhg@wucoireland.ie"
                  className="text-white hover:text-gold underline underline-offset-4"
                >
                  tadhg@wucoireland.ie
                </a>
              </dd>
            </div>
            <div>
              <dt className="font-display text-[11px] tracking-[0.3em] text-gold uppercase mb-1">
                Instagram
              </dt>
              <dd>
                <a
                  href="https://www.instagram.com/w.u.c.o_ireland/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-white hover:text-gold underline underline-offset-4"
                >
                  @w.u.c.o_ireland
                </a>
              </dd>
            </div>
          </dl>
        </section>
      </Container>
    </>
  );
}
