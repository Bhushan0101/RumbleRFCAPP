"use client";

import * as React from "react";
import { useActionState } from "react";
import {
  replyToTicket,
  updateTicketStatus,
  type TicketActionState,
} from "@/app/actions/tickets";
import {
  TICKET_STATUSES,
  TICKET_STATUS_LABEL,
  type TicketStatus,
} from "@/lib/tickets";

const initial: TicketActionState = { ok: false, message: "" };

export function TicketReplyForm({
  ticketId,
  status,
  canSetProcessing,
}: {
  ticketId: number;
  status: TicketStatus;
  /** Admin true; fighter false (fighter cannot set processing). */
  canSetProcessing: boolean;
}) {
  const [replyState, replyAction, replyPending] = useActionState(
    replyToTicket,
    initial,
  );
  const [statusState, statusAction, statusPending] = useActionState(
    updateTicketStatus,
    initial,
  );

  const availableStatuses: TicketStatus[] = canSetProcessing
    ? (TICKET_STATUSES as readonly TicketStatus[]).slice()
    : (["open", "closed"] as TicketStatus[]);

  return (
    <div className="space-y-4">
      {/* Reply form */}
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
            Attach screenshot (optional, max 5 MB)
          </span>
          <input
            type="file"
            name="attachment"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="text-xs text-muted"
          />
        </label>
        <div className="flex items-center justify-between">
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

      {/* Status control */}
      <form
        action={statusAction}
        className="bg-surface border border-border rounded-lg p-4 flex flex-wrap items-end gap-3"
      >
        <input type="hidden" name="ticket_id" value={ticketId} />
        <label className="block flex-1 min-w-[180px]">
          <span className="font-display text-[10px] tracking-wider text-gold uppercase block mb-1">
            Change status
          </span>
          <select
            name="status"
            defaultValue={status}
            className="w-full px-3 py-2 bg-bg border border-border text-white text-sm rounded"
          >
            {availableStatuses.map((s) => (
              <option key={s} value={s}>
                {TICKET_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={statusPending}
          className="bg-gold text-bg px-4 py-2 font-display text-xs tracking-wider hover:bg-gold-hi disabled:opacity-50"
        >
          {statusPending ? "Saving…" : "Update status →"}
        </button>
        {statusState.message && (
          <p
            className={`basis-full text-xs ${
              statusState.ok ? "text-emerald-300" : "text-red-300"
            }`}
          >
            {statusState.message}
          </p>
        )}
      </form>
    </div>
  );
}
