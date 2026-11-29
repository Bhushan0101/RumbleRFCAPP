export const TICKET_CATEGORIES = [
  "site_issue",
  "profile_update",
  "record_update",
  "other",
] as const;

export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

export const TICKET_CATEGORY_LABEL: Record<TicketCategory, string> = {
  site_issue: "Site issue",
  profile_update: "Profile update",
  record_update: "Record update",
  other: "Other",
};

export const TICKET_STATUSES = [
  "open",
  "processing",
  "pending_close",
  "closed",
] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const TICKET_STATUS_LABEL: Record<TicketStatus, string> = {
  open: "Open",
  processing: "Processing",
  pending_close: "Awaiting your confirmation",
  closed: "Closed",
};

export function isTicketCategory(v: unknown): v is TicketCategory {
  return (
    typeof v === "string" && (TICKET_CATEGORIES as readonly string[]).includes(v)
  );
}

export function isTicketStatus(v: unknown): v is TicketStatus {
  return (
    typeof v === "string" && (TICKET_STATUSES as readonly string[]).includes(v)
  );
}
