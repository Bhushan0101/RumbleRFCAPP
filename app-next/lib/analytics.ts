// Google Tag Manager, loaded only after the visitor accepts analytics.
//
// Privacy rules this file enforces:
//   - Google never receives the real URL or page title. Both can identify a
//     person or carry a secret (/fighters/12, ?q=<name>, ?token=<reset token>),
//     so every page is reported through the ROUTES list below.
//   - The portal and token-link pages are never reported, and Tag Manager is
//     not loaded when a visit starts on one of them.
//   - Tag Manager features that read forms, search terms or contact details
//     are blocked in the browser, whatever is switched on in the Google account.

export const GTM_ID = "GTM-5KGM532L";
const GA_MEASUREMENT_ID = "G-RZDE2ZNT5E"; // the GA4 property inside that container

// Container features that must not run here. `ogt_1p_data_v2` collects emails,
// phone numbers and addresses from pages; the `ccd_em_*` entries are GA4
// enhanced measurement (form, search, click and automatic page-view events).
const BLOCKED_TAGS = [
  "customScripts",
  "nonGooglePixels",
  "ogt_1p_data_v2",
  "ogt_auto_events",
  "ccd_em_form",
  "ccd_em_site_search",
  "ccd_em_page_view",
  "ccd_em_outbound_click",
  "ccd_em_download",
  "ccd_em_video",
  "ccd_em_scroll",
];

type Page = { path: string; title: string };
type Route = { match: RegExp; title: string; path?: string };

// `path` replaces the real path where it would identify a person.
const ROUTES: Route[] = [
  { match: /^\/$/, title: "Home" },
  { match: /^\/about$/, title: "About" },
  { match: /^\/contact$/, title: "Contact" },
  { match: /^\/privacy$/, title: "Privacy" },
  { match: /^\/terms$/, title: "Terms" },
  { match: /^\/terms\/fighter-registration$/, title: "Fighter registration terms" },
  { match: /^\/register$/, title: "Fighter registration" },
  { match: /^\/rankings$/, title: "Rankings" },
  { match: /^\/search$/, title: "Search" },
  { match: /^\/fighters$/, title: "Fighters" },
  { match: /^\/fighters\/[^/]+$/, title: "Fighter profile", path: "/fighters/profile" },
  { match: /^\/passport\/[^/]+$/, title: "Fighter passport", path: "/passport/view" },
  { match: /^\/clubs$/, title: "Clubs" },
  { match: /^\/clubs\/join$/, title: "Join as a club" },
  { match: /^\/clubs\/[^/]+$/, title: "Club page" },
  { match: /^\/promoters$/, title: "Promoters" },
  { match: /^\/promoters\/join$/, title: "Become a promoter" },
  { match: /^\/events$/, title: "Events" },
  { match: /^\/events\/\d+$/, title: "Event page" },
  { match: /^\/news$/, title: "News" },
  { match: /^\/news\/[^/]+$/, title: "News article", path: "/news/article" },
];

const PRIVATE = [
  /^\/portal(\/|$)/,
  /^\/clubs\/(onboarding|followup)$/,
  /^\/rankings\/share(\/|$)/,
];

const PRIVATE_PAGE: Page = { path: "/private", title: "Private area" };

function describe(pathname: string): Page {
  if (PRIVATE.some((p) => p.test(pathname))) return PRIVATE_PAGE;
  const route = ROUTES.find((r) => r.match.test(pathname));
  if (!route) return { path: "/other", title: "Other page" };
  return { path: route.path ?? pathname, title: route.title };
}

// Campaign tags are the only query parameters passed on, and only when they
// look like plain labels.
function campaignQuery(): string {
  const source = new URLSearchParams(window.location.search);
  const kept = new URLSearchParams();
  for (const key of ["utm_source", "utm_medium", "utm_campaign"]) {
    const value = source.get(key);
    if (value && /^[a-z][a-z0-9_-]{0,49}$/i.test(value)) kept.set(key, value);
  }
  const qs = kept.toString();
  return qs ? `?${qs}` : "";
}

function entryReferrer(): string {
  if (!document.referrer) return "";
  const url = new URL(document.referrer);
  return url.origin === window.location.origin
    ? url.origin + describe(url.pathname).path
    : `${url.origin}/`;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

let loaded = false;
let lastPathname: string | null = null;
let lastReportedUrl: string | null = null;
let enteredAt = 0;
let entryPage = "";
let pendingNavigationMethod = "direct";
let lastEventKey = "";
let lastEventAt = 0;

// Google's tag reads the `arguments` object itself, so this can't take rest
// parameters and push an array.
const gtag: (...args: unknown[]) => void = function () {
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer?.push(arguments);
};

function setDisabled(disabled: boolean) {
  (window as unknown as Record<string, unknown>)[`ga-disable-${GA_MEASUREMENT_ID}`] = disabled;
}

function load() {
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
  });
  window.dataLayer.push({ "gtm.blocklist": BLOCKED_TAGS });
  gtag("set", { send_page_view: false });
  gtag("js", new Date());
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.appendChild(script);
}

/** True only after the visitor has opted in and the current route is public. */
export function analyticsCanTrack(pathname = window.location.pathname): boolean {
  return loaded && lastPathname !== null && describe(pathname) !== PRIVATE_PAGE;
}

/**
 * Send a privacy-reviewed GA4 custom event through the existing GTM data
 * layer. Values passed here must be short, non-identifying public labels.
 * The guard makes instrumentation a no-op before consent and on private URLs.
 */
export function trackEvent(
  name: string,
  params: Record<string, string | number | boolean | undefined> = {},
): void {
  try {
    if (!analyticsCanTrack() || !/^[a-z][a-z0-9_]{0,39}$/.test(name)) return;
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, value]) =>
        typeof value === "string"
          ? value.length > 0 && value.length <= 100
          : value !== undefined,
      ),
    );
    // React event replay and nested click handlers must not create duplicates.
    const key = `${name}:${JSON.stringify(clean)}`;
    const now = Date.now();
    if (key === lastEventKey && now - lastEventAt < 750) return;
    lastEventKey = key;
    lastEventAt = now;
    gtag("event", name, clean);
  } catch {
    // Analytics must never affect a visitor's journey.
  }
}

/** Set by the client tracker before an App Router navigation. */
export function setNavigationMethod(method: string): void {
  pendingNavigationMethod = /^[a-z_]+$/.test(method) ? method : "other";
}

/** Report a page. Call only when analytics consent is granted. */
export function trackPage(pathname: string) {
  if (pathname === lastPathname) return;
  const page = describe(pathname);
  if (page === PRIVATE_PAGE && !loaded) return;

  if (!loaded) load();
  if (lastPathname === null) {
    setDisabled(false);
    gtag("consent", "update", { analytics_storage: "granted" });
  }
  const now = Date.now();
  if (lastPathname && enteredAt && describe(lastPathname) !== PRIVATE_PAGE) {
    trackEvent("page_time_spent", {
      page_path: describe(lastPathname).path,
      duration_seconds: Math.max(0, Math.round((now - enteredAt) / 1000)),
    });
  }
  lastPathname = pathname;
  enteredAt = now;
  if (!entryPage && page !== PRIVATE_PAGE) entryPage = page.path;

  const fields = {
    page_location:
      window.location.origin +
      page.path +
      (lastReportedUrl === null ? campaignQuery() : ""),
    page_title: page.title,
    page_referrer: lastReportedUrl ?? entryReferrer(),
  };
  // `set` also covers events Google sends by itself, such as engagement time.
  gtag("set", fields);
  if (page !== PRIVATE_PAGE) {
    gtag("event", "page_view", {
      ...fields,
      page_name: page.title,
      page_path: page.path,
      previous_page: lastReportedUrl ?? "",
      entry_page: entryPage,
      navigation_method: pendingNavigationMethod,
    });
    const viewEvent =
      page.path === "/rankings" ? "rankings_view" :
      page.path === "/clubs" ? "clubs_view" :
      page.path === "/events" ? "events_view" :
      undefined;
    if (viewEvent) trackEvent(viewEvent, { page_path: page.path });
  }
  lastReportedUrl = fields.page_location;
  pendingNavigationMethod = "link";
}

/** Stop measuring and delete Google's cookies. Returns true if it was running. */
export function stopAnalytics(): boolean {
  const wasRunning = loaded && lastPathname !== null;
  if (wasRunning) {
    trackEvent("page_time_spent", {
      page_path: describe(lastPathname as string).path,
      duration_seconds: Math.max(0, Math.round((Date.now() - enteredAt) / 1000)),
    });
    setDisabled(true);
    gtag("consent", "update", { analytics_storage: "denied" });
    lastPathname = null;
    enteredAt = 0;
  }
  const names = document.cookie
    .split("; ")
    .map((c) => c.split("=")[0])
    .filter((n) => n === "_ga" || n.startsWith("_ga_"));
  // Google sets them on the widest domain it can, so try each level.
  const labels = window.location.hostname.split(".");
  for (const name of names) {
    const expired = `${name}=; Path=/; Max-Age=0`;
    document.cookie = expired;
    labels.forEach((_, i) => {
      document.cookie = `${expired}; Domain=${labels.slice(i).join(".")}`;
    });
  }
  return wasRunning;
}
