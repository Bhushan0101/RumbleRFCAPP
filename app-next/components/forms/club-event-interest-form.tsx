"use client";

import * as React from "react";
import { useActionState } from "react";
import { registerClubInterest, type EventFlowState } from "@/app/actions/event-flow";

const initial: EventFlowState = { ok: false, message: "" };

export type ClubMemberOption = { id: number; name: string };
export type ClubEventOption = { id: number; title: string; startsAt: string | null };

const STATUS_LABEL: Record<string, string> = {
  interested: "Interested",
  pending_fighter: "Awaiting fighter",
  offered: "Bout offered",
  accepted: "Accepted",
  confirmed: "Confirmed",
};

export function ClubEventInterestForm({
  members,
  events,
  existing = {},
}: {
  members: ClubMemberOption[];
  events: ClubEventOption[];
  /** `${eventId}:${athleteId}` → existing registration status + whether this club raised it. */
  existing?: Record<string, { status: string; viaClub: boolean }>;
}) {
  const [state, action, pending] = useActionState(registerClubInterest, initial);
  const [eventId, setEventId] = React.useState<string>("");

  if (members.length === 0 || events.length === 0) {
    return (
      <p className="text-xs text-muted">
        {members.length === 0
          ? "Once you have approved fighters at this club, you can raise interest in events on their behalf."
          : "No upcoming events to register interest for."}
      </p>
    );
  }

  const selectedId = eventId ? Number(eventId) : null;

  // Build per-member disabled flag + label for the picker when an event is selected.
  const memberRows = members.map((m) => {
    const existingRow =
      selectedId != null ? existing[`${selectedId}:${m.id}`] : undefined;
    return { ...m, existing: existingRow };
  });

  // The "already registered" list under the form — all rows across all upcoming
  // events where this club's fighters are on record.
  const alreadyList = events.flatMap((e) =>
    members
      .map((m) => {
        const row = existing[`${e.id}:${m.id}`];
        if (!row) return null;
        return { event: e, member: m, ...row };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null),
  );

  return (
    <div className="space-y-4">
      <form action={action} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] items-end">
        <label className="block">
          <span className="font-display text-[10px] tracking-wider text-gold uppercase block mb-1">
            Event
          </span>
          <select
            name="event_id"
            required
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            className="w-full px-3 py-2 bg-bg border border-border text-white text-sm rounded"
          >
            <option value="" disabled>— pick event —</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
                {e.startsAt ? ` · ${e.startsAt}` : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="font-display text-[10px] tracking-wider text-gold uppercase block mb-1">
            Fighter
          </span>
          <select
            name="athlete_id"
            required
            defaultValue=""
            className="w-full px-3 py-2 bg-bg border border-border text-white text-sm rounded"
          >
            <option value="" disabled>— pick fighter —</option>
            {memberRows.map((m) => (
              <option
                key={m.id}
                value={m.id}
                disabled={Boolean(m.existing)}
              >
                {m.name}
                {m.existing
                  ? ` · already ${STATUS_LABEL[m.existing.status] ?? m.existing.status}`
                  : ""}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={pending}
          className="bg-emerald text-white px-4 py-2 text-xs font-display tracking-wider hover:bg-emerald-hi rounded disabled:opacity-60 self-end"
        >
          {pending ? "Sending…" : "RAISE INTEREST →"}
        </button>
        {state.message && (
          <p
            className={`sm:col-span-3 text-xs ${
              state.ok ? "text-emerald-300" : "text-red-300"
            }`}
          >
            {state.message}
          </p>
        )}
      </form>

      {alreadyList.length > 0 && (
        <div className="border-t border-border pt-3">
          <h3 className="font-display text-[10px] tracking-wider text-gold uppercase mb-2">
            Already registered
          </h3>
          <ul className="space-y-1">
            {alreadyList.map((r, i) => (
              <li key={i} className="text-xs text-muted">
                <span className="text-white">{r.member.name}</span>
                {" · "}
                {r.event.title}
                {" · "}
                <span className="text-emerald-300">
                  {STATUS_LABEL[r.status] ?? r.status}
                </span>
                {" · "}
                <span className="text-muted">
                  {r.viaClub ? "via this club" : "by fighter"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
