"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { setNavigationMethod, trackEvent, trackPage } from "@/lib/analytics";

/** Global, consent-gated public-site instrumentation. No form values are read. */
export function AnalyticsTracker({ consent }: { consent: string }) {
  const pathname = usePathname();

  React.useEffect(() => {
    if (consent === "granted") trackPage(pathname);
  }, [consent, pathname]);

  React.useEffect(() => {
    if (consent !== "granted") return;
    const onPopState = () => setNavigationMethod("history");
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!target || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const raw = target.getAttribute("href");
      if (!raw) return;
      let url: URL;
      try { url = new URL(raw, window.location.href); } catch { return; }
      const location = target.closest("footer") ? "footer" : target.closest("header") ? "header" : target.closest("nav") ? "sidebar" : "content";
      if (url.origin === window.location.origin) {
        setNavigationMethod(location === "header" ? "menu" : "link");
        // Navigation labels come from visible text only; no URL query data.
        if (location !== "content" || target.closest("nav")) {
          trackEvent("navigation_click", {
            menu_item: (target.textContent || "link").trim().slice(0, 80),
            source_page: pathname,
            destination_page: url.pathname,
            menu_location: location === "header" && target.closest(".lg\\:hidden") ? "mobile_menu" : location,
          });
        }
      } else if (/^https?:$/.test(url.protocol)) {
        trackEvent("outbound_link_click", { link_domain: url.hostname.slice(0, 80), link_location: location });
      }
      if (/\.(pdf|csv|xlsx?|docx?|zip)$/i.test(url.pathname)) {
        trackEvent("file_download", { file_type: (url.pathname.split(".").pop() || "file").toLowerCase() });
      }
    };
    const onSubmit = (event: Event) => {
      const form = event.target as HTMLFormElement;
      if (form?.dataset.analyticsSearch !== undefined) trackEvent("site_search", { search_location: form.dataset.analyticsSearch || "site" });
    };
    window.addEventListener("popstate", onPopState);
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    return () => {
      window.removeEventListener("popstate", onPopState);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
    };
  }, [consent, pathname]);

  React.useEffect(() => {
    if (consent !== "granted") return;
    const milestones = [25, 50, 75, 90];
    const sent = new Set<number>();
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max <= 0) return;
      const percent = (window.scrollY / max) * 100;
      for (const milestone of milestones) {
        if (percent >= milestone && !sent.has(milestone)) {
          sent.add(milestone);
          trackEvent("scroll_depth", { percent_scrolled: milestone, page_path: pathname });
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [consent, pathname]);

  return null;
}
