"use client";

import { useEffect, useRef } from "react";
import { trackEvent } from "@/lib/analytics";

/** Fires one public, consent-gated event when a server-rendered view mounts. */
export function AnalyticsEvent({
  name,
  params = {},
}: {
  name: string;
  params?: Record<string, string | number | boolean | undefined>;
}) {
  const sent = useRef(false);
  useEffect(() => {
    // Root consent/page tracking may initialise in the same hydration pass.
    // Defer one task so this event is not lost to effect ordering; trackEvent
    // remains a no-op if consent was not granted.
    const timer = window.setTimeout(() => {
      if (!sent.current) {
        sent.current = true;
        trackEvent(name, params);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [name, params]);
  return null;
}
