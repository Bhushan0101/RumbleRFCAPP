"use client";

import * as React from "react";
import { trackEvent } from "@/lib/analytics";

/** A public external link with an explicit semantic analytics event. */
export function TrackedLink({
  event,
  params,
  children,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  event: string;
  params?: Record<string, string | number | boolean | undefined>;
}) {
  return (
    <a
      {...props}
      onClick={(e) => {
        trackEvent(event, params);
        props.onClick?.(e);
      }}
    >
      {children}
    </a>
  );
}
