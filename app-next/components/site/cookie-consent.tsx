"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { stopAnalytics } from "@/lib/analytics";
import { AnalyticsTracker } from "@/components/site/analytics-tracker";
import {
  onOpenCookieSettings,
  openCookieSettings,
  readConsent,
  saveConsent,
  subscribeConsent,
} from "@/lib/consent";

/** Cookie banner, preferences dialog and consent-gated page tracking. */
export function CookieConsent() {
  // null on the server and during hydration, so the banner never flashes for
  // visitors who have already chosen.
  const consent = React.useSyncExternalStore(
    subscribeConsent,
    readConsent,
    () => null,
  );
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const analyticsRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (consent !== null && consent !== "granted") stopAnalytics();
  }, [consent]);

  const openDialog = React.useCallback(() => {
    if (analyticsRef.current) {
      analyticsRef.current.checked = readConsent() === "granted";
    }
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
  }, []);

  React.useEffect(() => onOpenCookieSettings(openDialog), [openDialog]);

  function choose(value: "granted" | "denied") {
    dialogRef.current?.close();
    // Google's script can't be unloaded, so a withdrawal reloads the page.
    const reload = value === "denied" && stopAnalytics();
    saveConsent(value);
    if (reload) window.location.reload();
  }

  return (
    <>
      {consent !== null && <AnalyticsTracker consent={consent} />}
      {consent === "unset" && (
        <section
          aria-label="Cookie consent"
          className="fixed inset-x-0 bottom-0 z-40 max-h-[80vh] overflow-y-auto border-t border-gold/50 bg-surface shadow-2xl"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 md:flex-row md:items-center md:justify-between md:gap-8 md:px-6">
            <div className="text-sm leading-relaxed text-muted">
              <h2 className="mb-1.5 font-display text-base tracking-wider text-white">
                Cookies on this site
              </h2>
              <p>
                We use essential cookies to make the site work. With your
                permission, we also use Google Analytics cookies to see which
                pages are visited. They stay off unless you accept.{" "}
                <Link
                  href="/privacy#cookies"
                  className="text-white underline underline-offset-4 hover:text-gold"
                >
                  Cookie details
                </Link>
              </p>
            </div>
            <div className="flex flex-shrink-0 flex-wrap gap-2">
              <Button
                variant="gold"
                size="sm"
                className="flex-1 whitespace-nowrap py-3"
                onClick={() => choose("granted")}
              >
                Accept
              </Button>
              <Button
                variant="gold"
                size="sm"
                className="flex-1 whitespace-nowrap py-3"
                onClick={() => choose("denied")}
              >
                Reject
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="flex-1 whitespace-nowrap py-3"
                onClick={openDialog}
              >
                Manage preferences
              </Button>
            </div>
          </div>
        </section>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby="cookie-settings-title"
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-gold/50 bg-surface p-5 text-white shadow-2xl backdrop:bg-black/70 md:p-6"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            choose(analyticsRef.current?.checked ? "granted" : "denied");
          }}
        >
          <h2
            id="cookie-settings-title"
            className="font-display text-xl tracking-wider"
          >
            Cookie preferences
          </h2>
          <div className="mt-5 space-y-4 text-sm leading-relaxed text-muted">
            <div className="border-b border-border pb-4">
              <p className="flex items-center justify-between gap-4 font-bold text-white">
                Essential
                <span className="text-xs font-normal text-muted">Always on</span>
              </p>
              <p className="mt-1">
                Keep you signed in and remember your cookie choice.
              </p>
            </div>
            <div>
              <label className="flex cursor-pointer items-center justify-between gap-4 font-bold text-white">
                Analytics
                <input
                  ref={analyticsRef}
                  type="checkbox"
                  aria-describedby="cookie-analytics-note"
                  className="h-5 w-5 accent-gold"
                />
              </label>
              <p id="cookie-analytics-note" className="mt-1">
                Google Analytics counts visits to public pages. We don&apos;t
                send it names, form answers, medical information or anything
                from the member portal.
              </p>
            </div>
            {consent === "granted" && (
              <p>
                Turning analytics off deletes its cookies and reloads this
                page, so finish any form you are filling in first.
              </p>
            )}
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button type="submit" variant="gold" size="sm" className="py-3">
              Save preferences
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="py-3"
              onClick={() => dialogRef.current?.close()}
            >
              Cancel
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export function CookieSettingsButton() {
  return (
    <button type="button" className="cursor-pointer" onClick={openCookieSettings}>
      Cookie settings
    </button>
  );
}
