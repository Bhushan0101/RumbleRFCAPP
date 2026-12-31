"use client";

import { useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";

export type Tab = {
  id: string;
  label: string;
  panel: ReactNode;
};

export function ClubTabs({ tabs }: { tabs: Tab[] }) {
  const [active, setActive] = useState(tabs[0]?.id ?? "");
  const activeTab = tabs.find((t) => t.id === active) ?? tabs[0];

  return (
    <>
      <nav
        role="tablist"
        aria-label="Club sections"
        className="sticky top-14 z-20 -mx-4 bg-bg/95 backdrop-blur border-y border-border"
      >
        {/* Horizontally scrollable on mobile; snap for crisp paging */}
        <ul
          className="flex gap-1 overflow-x-auto px-4 py-2 snap-x"
          style={{ scrollbarWidth: "none" }}
        >
          {tabs.map((t) => {
            const on = t.id === active;
            return (
              <li key={t.id} className="shrink-0 snap-start">
                <button
                  type="button"
                  role="tab"
                  aria-selected={on}
                  aria-controls={`panel-${t.id}`}
                  onClick={() => {
                    setActive(t.id);
                    trackEvent("club_filter", { filter_type: "club_tab", filter_value: t.id });
                  }}
                  className={`px-4 py-2 font-display text-xs tracking-wider uppercase transition-colors whitespace-nowrap rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                    on
                      ? "bg-gold text-bg"
                      : "text-muted hover:text-white hover:bg-surface-2"
                  }`}
                >
                  {t.label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div
        role="tabpanel"
        id={`panel-${activeTab?.id ?? ""}`}
        className="space-y-6"
      >
        {activeTab?.panel}
      </div>
    </>
  );
}
