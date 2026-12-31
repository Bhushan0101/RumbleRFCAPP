import { Sparkles } from "lucide-react";
import { Container } from "@/components/ui/container";

/** Branded notice for public areas still being expanded. */
export function ComingSoonBanner({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Container className="pt-8">
      <section
        className="relative overflow-hidden rounded-2xl border border-gold/60 px-5 py-5 shadow-[0_12px_40px_rgba(0,0,0,0.2)] md:px-7 md:py-6"
        style={{
          background:
            "linear-gradient(120deg, rgba(7,37,27,0.98) 0%, rgba(11,73,54,0.96) 55%, rgba(112,80,26,0.86) 100%)",
        }}
      >
        <div
          aria-hidden
          className="absolute -right-12 -top-20 size-52 rounded-full border border-gold/25"
        />
        <div
          aria-hidden
          className="absolute right-8 top-6 size-28 rounded-full border border-gold/15"
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-gold/70 bg-gold/15 text-gold">
            <Sparkles className="size-5" aria-hidden />
          </span>
          <div>
            <p className="font-display text-[10px] font-bold tracking-[0.25em] text-gold uppercase">
              Coming soon
            </p>
            <h2 className="mt-1 font-display text-xl tracking-wider text-white md:text-2xl">
              {title}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[#d7e4dd]">{children}</p>
          </div>
        </div>
      </section>
    </Container>
  );
}
