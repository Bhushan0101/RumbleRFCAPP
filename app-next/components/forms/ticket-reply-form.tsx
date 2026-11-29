"use client";

import * as React from "react";
import { useActionState } from "react";
import {
  replyToTicket,
  updateTicketStatus,
  type TicketActionState,
} from "@/app/actions/tickets";
import {
  TICKET_STATUS_LABEL,
  type TicketStatus,
} from "@/lib/tickets";

const initial: TicketActionState = { ok: false, message: "" };

/**
 * Reply-only form (lives at the bottom of the thread). Status change moved
 * to TicketStatusControl which sits in the top metadata panel.
 */
export function TicketReplyForm({
  ticketId,
  disabled = false,
}: {
  ticketId: number;
  /** When the ticket is closed, replies are disabled. */
  disabled?: boolean;
}) {
  const [replyState, replyAction, replyPending] = useActionState(
    replyToTicket,
    initial,
  );

  if (disabled) {
    return (
      <div className="bg-surface border border-dashed border-border rounded-lg p-4 text-xs text-muted">
        This ticket is closed. Reopen it from the status panel at the top if
        you need to add more.
      </div>
    );
  }

  return (
    <form
      action={replyAction}
      className="bg-surface border border-border rounded-lg p-4 space-y-3"
    >
      <input type="hidden" name="ticket_id" value={ticketId} />
      <label className="block">
        <span className="font-display text-[10px] tracking-wider text-gold uppercase block mb-1">
          Your reply
        </span>
        <textarea
          name="body"
          required
          rows={4}
          maxLength={4000}
          className="w-full px-3 py-2 bg-bg border border-border text-white text-sm rounded"
        />
      </label>
      <label className="block">
        <span className="font-display text-[10px] tracking-wider text-gold uppercase block mb-1">
          Attach screenshot (optional, max 10 MB)
        </span>
        <input
          type="file"
          name="attachment"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="text-xs text-muted"
        />
      </label>
      <div className="flex items-center justify-between gap-3">
        {replyState.message && (
          <p
            className={`text-xs ${
              replyState.ok ? "text-emerald-300" : "text-red-300"
            }`}
          >
            {replyState.message}
          </p>
        )}
        <button
          type="submit"
          disabled={replyPending}
          className="ml-auto bg-emerald text-white px-4 py-2 font-display text-xs tracking-wider hover:bg-emerald-hi disabled:opacity-50"
        >
          {replyPending ? "Sending…" : "Post reply →"}
        </button>
      </div>
    </form>
  );
}

/**
 * Status dropdown + contextual CTAs. Lives in the top metadata panel.
 * - Admin can set open / processing / closed (the server coerces closed →
 *   pending_close unless the ticket is already pending_close).
 * - Fighter picks open or closed.
 * - When pending_close, the fighter also sees explicit Confirm close /
 *   Reopen buttons so the two-step close is obvious.
 */
export function TicketStatusControl({
  ticketId,
  status,
  role,
}: {
  ticketId: number;
  status: TicketStatus;
  role: "admin" | "fighter";
}) {
  const [state, action, pending] = useActionState(updateTicketStatus, initial);

  // What options do we offer in the dropdown?
  const options: TicketStatus[] =
    role === "admin"
      ? // Admin picks from these three. Server turns "closed" into
        // "pending_close" when appropriate.
        ["open", "processing", "closed"]
      : status === "pending_close"
        ? ["closed", "open"]
        : ["open", "closed"];

  return (
    <div className="bg-bg border border-border rounded-lg p-3">
      <p className="font-display text-[10px] tracking-wider text-gold uppercase mb-2">
        Status
      </p>

      {/* Contextual CTA buttons for the fighter on pending_close. */}
      {role === "fighter" && status === "pending_close" && (
        <div className="mb-3 space-y-2">
          <p className="text-xs text-white">
            W.U.C.O marked this resolved. Confirm to close it, or reopen if
            there&apos;s still more to discuss.
          </p>
          <div className="flex flex-wrap gap-2">
            <StatusButton
              ticketId={ticketId}
              action={action}
              target="closed"
              label="Confirm close"
              className="bg-emerald text-white hover:bg-emerald-hi"
            />
            <StatusButton
              ticketId={ticketId}
              action={action}
              target="open"
              label="Reopen"
              className="border border-gold text-gold hover:bg-gold hover:text-bg"
            />
          </div>
        </div>
      )}

      <form action={action} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="ticket_id" value={ticketId} />
        <label className="block flex-1 min-w-[160px]">
          <span className="sr-only">Change status</span>
          <select
            name="status"
            defaultValue={status === "pending_close" && role === "admin" ? "closed" : status}
            className="w-full px-3 py-2 bg-bg border border-border text-white text-sm rounded"
          >
            {options.map((s) => (
              <option key={s} value={s}>
                {TICKET_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={pending}
          className="bg-gold text-bg px-3 py-2 font-display text-[10px] tracking-wider hover:bg-gold-hi disabled:opacity-50 rounded"
        >
          {pending ? "Saving…" : "Update →"}
        </button>
      </form>
      {state.message && (
        <p
          className={`mt-2 text-xs ${
            state.ok ? "text-emerald-300" : "text-red-300"
          }`}
        >
          {state.message}
        </p>
      )}
    </div>
  );
}

function StatusButton({
  ticketId,
  action,
  target,
  label,
  className,
}: {
  ticketId: number;
  action: (payload: FormData) => void;
  target: TicketStatus;
  label: string;
  className: string;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="ticket_id" value={ticketId} />
      <input type="hidden" name="status" value={target} />
      <button
        type="submit"
        className={`px-3 py-1.5 font-display text-[10px] tracking-wider rounded-full ${className}`}
      >
        {label}
      </button>
    </form>
  );
}
