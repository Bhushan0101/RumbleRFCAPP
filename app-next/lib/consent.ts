// Cookie-consent record. Stored in one first-party cookie that lasts six
// months, after which the visitor is asked again (Irish DPC cookie guidance).
// No cookie, an old version or an unreadable value all mean "not asked yet".

const COOKIE_NAME = "wuco_consent";
const VERSION = "v1"; // bump to ask everyone again, e.g. if a new category is added
const MAX_AGE_SECONDS = 60 * 60 * 24 * 182;
const CHANGE_EVENT = "wuco:consent-change";
const OPEN_EVENT = "wuco:open-cookie-settings";

export type Consent = "unset" | "granted" | "denied";

export function readConsent(): Consent {
  const entry = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${COOKIE_NAME}=`));
  const value = entry?.slice(COOKIE_NAME.length + 1);
  if (value === `${VERSION}.analytics-granted`) return "granted";
  if (value === `${VERSION}.analytics-denied`) return "denied";
  return "unset";
}

export function saveConsent(value: "granted" | "denied") {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE_NAME}=${VERSION}.analytics-${value}; Path=/; Max-Age=${MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeConsent(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  // Picks up a choice made in another tab when this one is shown again.
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    document.removeEventListener("visibilitychange", onChange);
  };
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenCookieSettings(handler: () => void) {
  window.addEventListener(OPEN_EVENT, handler);
  return () => window.removeEventListener(OPEN_EVENT, handler);
}
