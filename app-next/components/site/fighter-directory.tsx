"use client";

import * as React from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { classDisplayName, martialArtName, martialArtRequiresClass } from "@/lib/martial-arts";
import { divisionShortLabel } from "@/lib/divisions";
import { trackEvent } from "@/lib/analytics";

export type DirectoryFighter = {
  id: number;
  name: string;
  martialArt: string;
  division: string;
  classCode: string | null;
  country: string;
  wins: number;
  losses: number;
  draws: number;
  portraitUrl: string | null;
  passport: { fighterNo: string } | null;
};

/** Search is deliberately limited to the roster supplied by the server. */
export function FighterDirectory({
  fighters,
  showWeightClass = false,
}: {
  fighters: DirectoryFighter[];
  showWeightClass?: boolean;
}) {
  const [query, setQuery] = React.useState("");
  const normalised = query.trim().toLocaleLowerCase();
  const visible = normalised
    ? fighters.filter((fighter) =>
        [fighter.name, fighter.passport?.fighterNo ?? "", fighter.country, martialArtName(fighter.martialArt)]
          .join(" ")
          .toLocaleLowerCase()
          .includes(normalised),
      )
    : fighters;

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted" aria-live="polite">
          Showing <span className="text-white font-medium">{visible.length}</span> of {fighters.length} fighters
        </p>
        <div className="relative w-full sm:w-80">
          <Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onBlur={() => {
              if (query.trim()) trackEvent("fighters_search", { search_scope: "visible_directory" });
            }}
            placeholder="Search shown fighters"
            aria-label="Search shown fighters"
            className="w-full rounded-lg border border-border bg-surface py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-muted focus:border-gold focus:outline-none"
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted">
          No shown fighters match your search.
        </p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {visible.map((f) => (
            <Link
              key={f.id}
              href={`/fighters/${f.id}`}
              className="group bg-surface border border-border overflow-hidden"
            >
              <div className="aspect-[4/5] bg-surface-3 relative overflow-hidden">
                {f.portraitUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={f.portraitUrl}
                    alt={f.name}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="absolute inset-0 grid place-items-center">
                    <span className="font-display text-7xl text-muted/40">
                      {f.name[0]?.toUpperCase()}
                    </span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/40 to-transparent" />
                <div className="absolute left-4 right-4 bottom-4">
                  <p className="font-display text-[10px] tracking-wider text-gold">
                    {f.passport?.fighterNo ?? "UNRANKED"}
                  </p>
                  <h3 className="font-display text-xl text-white tracking-wider mt-1">
                    {f.name}
                  </h3>
                </div>
              </div>
              <div className="p-4 flex flex-col gap-1 text-xs text-muted">
                <span>
                  <span className="text-white">{martialArtName(f.martialArt) || "—"}</span>
                  {martialArtRequiresClass(f.martialArt) && (
                    <>
                      {" · "}
                      {classDisplayName(f.martialArt, f.classCode) || "No class"}
                    </>
                  )}
                </span>
                <span>
                  {showWeightClass && `${divisionShortLabel(f.division) || "—"} · `}
                  {f.country || "Ireland"}
                </span>
                <span className="text-white font-display tracking-wider mt-1">
                  {f.wins}–{f.losses}–{f.draws}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
