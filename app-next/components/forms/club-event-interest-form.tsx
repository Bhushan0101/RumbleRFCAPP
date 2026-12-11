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
  const [picked, setPicked] = React.useState<Set<number>>(new Set());
  const formRef = React.useRef<HTMLFormElement>(null);

  // Reset selection after a successful submit.
  const lastMessageRef = React.useRef<string>("");
  React.useEffect(() => {
    if (state.message && state.message !== lastMessageRef.current) {
      lastMessageRef.current = state.message;
      if (state.ok) setPicked(new Set());
    }
  }, [state]);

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

  const selectableRows = memberRows.filter((m) => !m.existing);
  const allSelected =
    selectableRows.length > 0 && selectableRows.every((m) => picked.has(m.id));

  function toggle(id: number) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (allSelected) {
      setPicked(new Set());
    } else {
      setPicked(new Set(selectableRows.map((m) => m.id)));
    }
  }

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
      <form ref={formRef} action={action} className="space-y-3">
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
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="font-display text-[10px] tracking-wider text-gold uppercase">
              Fighters
            </span>
            {selectableRows.length > 1 && (
              <button
                type="button"
                onClick={toggleAll}
                className="text-[10px] font-display tracking-wider text-gold uppercase hover:text-white"
              >
                {allSelected ? "Clear" : "Select all"}
              </button>
            )}
          </div>
          <ul className="border border-border rounded divide-y divide-border max-h-56 overflow-y-auto bg-bg">
            {memberRows.map((m) => {
              const disabled = Boolean(m.existing);
              const checked = picked.has(m.id);
              return (
                <li key={m.id}>
                  <label
                    className={`flex items-center gap-3 px-3 py-2 text-sm cursor-pointer ${
                      disabled ? "opacity-60 cursor-not-allowed" : "hover:bg-border/30"
                    }`}
                  >
                    <input
                      type="checkbox"
                      name="athlete_ids"
                      value={m.id}
                      checked={checked}
                      disabled={disabled}
                      onChange={() => !disabled && toggle(m.id)}
                      className="accent-emerald"
                    />
                    <span className="flex-1 text-white">{m.name}</span>
                    {m.existing && (
                      <span className="text-[11px] text-muted">
                        already {STATUS_LABEL[m.existing.status] ?? m.existing.status}
                      </span>
                    )}
                  </label>
                </li>
              );
            })}
          </ul>
          {selectableRows.length === 0 && selectedId != null && (
            <p className="mt-1 text-[11px] text-muted">
              Every fighter in your club is already on this event's list.
            </p>
          )}
        </div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] text-muted">
            {picked.size === 0
              ? "Tick one or more fighters, then raise interest."
              : `${picked.size} fighter${picked.size === 1 ? "" : "s"} selected.`}
          </p>
          <button
            type="submit"
            disabled={pending || picked.size === 0 || !eventId}
            className="bg-emerald text-white px-4 py-2 text-xs font-display tracking-wider hover:bg-emerald-hi rounded disabled:opacity-60"
          >
            {pending ? "Sending…" : "RAISE INTEREST →"}
          </button>
        </div>
        {state.message && (
          <p
            className={`text-xs ${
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
