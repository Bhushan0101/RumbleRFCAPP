import { Container } from "@/components/ui/container";
import { prisma } from "@/lib/prisma";
import { ShieldCheck } from "lucide-react";

export async function FighterCountFeature() {
  const [total, men, women] = await Promise.all([
    prisma.fighterProfile.count({ where: { approvalStatus: "approved" } }).catch(() => 0),
    prisma.fighterProfile
      .count({ where: { approvalStatus: "approved", athlete: { gender: "male" } } })
      .catch(() => 0),
    prisma.fighterProfile
      .count({ where: { approvalStatus: "approved", athlete: { gender: "female" } } })
      .catch(() => 0),
  ]);

  return (
    <section className="py-10">
      <Container>
        <div className="relative overflow-hidden rounded-2xl border-2 border-gold/60 bg-gradient-to-br from-[#0a2f23] via-[#0b3d2e] to-[#07251b]">
          <div className="absolute inset-0 pointer-events-none opacity-[0.05]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,#d4a53a,transparent_40%),radial-gradient(circle_at_80%_80%,#d4a53a,transparent_40%)]" />
          </div>

          <div className="relative grid gap-8 md:grid-cols-[1.2fr_1fr] md:items-center p-6 md:p-10">
            {/* Headline column */}
            <div className="flex items-center gap-5">
              <div className="shrink-0 inline-flex items-center justify-center size-16 md:size-20 rounded-full bg-gold/15 border border-gold/40">
                <ShieldCheck className="size-8 md:size-10 text-gold" strokeWidth={1.5} />
              </div>
              <div className="min-w-0">
                <p className="font-display text-[10px] md:text-[11px] tracking-[0.4em] text-gold uppercase mb-2">
                  Our roster
                </p>
                <p className="font-display font-black text-5xl md:text-6xl text-white tracking-wider leading-none">
                  {total.toLocaleString()}
                </p>
                <p className="font-display text-xs md:text-sm text-white tracking-wider uppercase mt-3">
                  Approved <span className="text-gold">WUCO</span> fighters
                </p>
              </div>
            </div>

            {/* Breakdown column */}
            <div className="md:border-l md:border-gold/25 md:pl-10">
              <p className="font-display text-[10px] tracking-[0.3em] text-gold uppercase mb-3">
                Breakdown
              </p>
              <dl className="grid grid-cols-2 gap-3">
                <Stat label="Men" value={men} />
                <Stat label="Women" value={women} />
              </dl>
              <p className="text-[11px] text-[#cfe3d8]/80 leading-relaxed mt-4">
                Each fighter has been reviewed and issued a WUCO digital
                passport. Numbers update automatically on approval.
              </p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-black/25 border border-gold/20 px-4 py-3">
      <dt className="text-[10px] tracking-[0.2em] text-gold uppercase">
        {label}
      </dt>
      <dd className="font-display text-3xl text-white tracking-wider leading-none mt-2">
        {value.toLocaleString()}
      </dd>
    </div>
  );
}
