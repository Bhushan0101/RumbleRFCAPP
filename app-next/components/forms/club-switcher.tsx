"use client";

import * as React from "react";
import { useActionState } from "react";
import {
  leaveClub,
  setPendingGymName,
  type ClubSelfServeState,
} from "@/app/actions/club-self-serve";
import { requestClubJoin, type ClubFlowState } from "@/app/actions/club";

const initialSelf: ClubSelfServeState = { ok: false, message: "" };
const initialJoin: ClubFlowState = { ok: false, message: "" };

export type ClubOption = { id: number; name: string; city: string };

export function ClubSwitcher({
  currentGymId,
  currentGymName,
  pendingGymName,
  hasPendingJoin,
  pendingJoinGymName,
  gyms,
}: {
  currentGymId: number | null;
  currentGymName: string;
  pendingGymName: string;
  hasPendingJoin: boolean;
  pendingJoinGymName: string;
  gyms: ClubOption[];
}) {
  const [open, setOpen] = React.useState(false);
  const [choice, setChoice] = React.useState<string>("");
  const [freeText, setFreeText] = React.useState<string>("");
  const [message, setMessage] = React.useState<string>("");

  const [leaveState, leaveAction, leavePending] = useActionState(leaveClub, initialSelf);
  const [freeState, freeAction, freePending] = useActionState(setPendingGymName, initialSelf);
  const [joinState, joinAction, joinPending] = useActionState(requestClubJoin, initialJoin);

  React.useEffect(() => {
    if (leaveState.ok || freeState.ok || joinState.ok) {
      const t = setTimeout(() => setOpen(false), 1800);
      return () => clearTimeout(t);
    }
  }, [leaveState.ok, freeState.ok, joinState.ok]);

  const banner =
    [leaveState, freeState, joinState]
      .filter((s) => s.message)
      .slice(-1)[0] ?? null;

  const canLeave = !!currentGymId;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs text-gold font-display tracking-wider underline hover:text-gold-hi"
      >
        {currentGymId || pendingGymName ? "Change club" : "Add your club"}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[70] bg-black/70 flex items-center justify-center p-4 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="bg-surface border border-border rounded-2xl max-w-xl w-full p-6 shadow-2xl my-6">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-xl tracking-wider text-white">
                  Your club
                </h2>
                <p className="text-xs text-muted mt-1">
                  {currentGymId
                    ? `You're currently affiliated with ${currentGymName}.`
                    : pendingGymName
                      ? `You entered "${pendingGymName}" — WUCO admin will onboard it.`
                      : "Pick your club from the list or enter a free-text name."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-white/60 hover:text-white text-2xl leading-none"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            {banner?.message && (
              <p
                className={`mt-4 p-3 rounded-lg text-sm border ${
                  banner.ok
                    ? "border-emerald/60 bg-emerald/10 text-white"
                    : "border-red-500 bg-red-500/10 text-red-200"
                }`}
              >
                {banner.message}
              </p>
            )}

            {hasPendingJoin && (
              <div className="mt-4 p-3 border border-gold/40 bg-gold/5 rounded-lg text-xs text-white/85">
                You have a pending request to join{" "}
                <span className="text-gold">{pendingJoinGymName}</span>. The
                club admin will approve or decline it.
              </div>
            )}

            {canLeave && (
              <form action={leaveAction} className="mt-5 border border-border rounded-lg p-4">
                <p className="font-display text-xs tracking-wider text-gold uppercase mb-2">
                  Leave {currentGymName}
                </p>
                <p className="text-xs text-muted mb-3">
                  You can walk out any time — no approval needed. You can then
                  pick a new club or enter a free-text gym name.
                </p>
                <button
                  type="submit"
                  disabled={leavePending}
                  className="border border-red-500/60 text-red-200 px-4 py-2 text-xs font-display tracking-wider uppercase rounded-full hover:bg-red-500 hover:text-white disabled:opacity-50"
                >
                  {leavePending ? "Leaving…" : "Leave club"}
                </button>
              </form>
            )}

            {!canLeave && (
              <>
                <form action={joinAction} className="mt-5 border border-border rounded-lg p-4 space-y-3">
                  <p className="font-display text-xs tracking-wider text-gold uppercase">
                    Join a listed WUCO club
                  </p>
                  <p className="text-xs text-muted">
                    The club admin reviews the request. You&apos;ll get a notification
                    when they approve or decline.
                  </p>
                  <select
                    name="gym_id"
                    value={choice}
                    onChange={(e) => setChoice(e.target.value)}
                    className="w-full px-4 py-3 bg-bg border border-border text-white focus:border-gold outline-none rounded-lg"
                  >
                    <option value="">— pick a club —</option>
                    {gyms.map((g) => (
                      <option key={g.id} value={String(g.id)}>
                        {g.name}
                        {g.city ? ` · ${g.city}` : ""}
                      </option>
                    ))}
                  </select>
                  <label className="block">
                    <span className="font-display text-[10px] tracking-wider text-gold uppercase block mb-1">
                      Optional note to coach
                    </span>
                    <textarea
                      name="message"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      rows={2}
                      maxLength={1000}
                      className="w-full px-3 py-2 bg-bg border border-border text-white focus:border-gold outline-none rounded-lg text-sm"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={joinPending || !choice}
                    className="bg-emerald text-white px-4 py-2 text-xs font-display tracking-wider uppercase rounded-full hover:bg-emerald-hi disabled:opacity-50"
                  >
                    {joinPending ? "Requesting…" : "Request to join"}
                  </button>
                </form>

                <form action={freeAction} className="mt-4 border border-border rounded-lg p-4 space-y-3">
                  <p className="font-display text-xs tracking-wider text-gold uppercase">
                    My gym isn&apos;t listed
                  </p>
                  <p className="text-xs text-muted">
                    Enter the gym name. It&apos;s set immediately and a WUCO admin
                    will reach out to onboard the club.
                  </p>
                  <input
                    name="gym_name"
                    value={freeText}
                    onChange={(e) => setFreeText(e.target.value)}
                    maxLength={200}
                    required
                    placeholder="Where you train"
                    className="w-full px-4 py-3 bg-bg border border-border text-white focus:border-gold outline-none rounded-lg"
                  />
                  <button
                    type="submit"
                    disabled={freePending || !freeText.trim()}
                    className="bg-gold text-bg px-4 py-2 text-xs font-display tracking-wider uppercase rounded-full hover:bg-gold-hi disabled:opacity-50"
                  >
                    {freePending ? "Saving…" : "Set gym name"}
                  </button>
                </form>
              </>
            )}

            <div className="mt-5 text-right">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-xs text-muted hover:text-white underline"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
