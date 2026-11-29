import type * as React from "react";
import { TICKET_CATEGORY_LABEL, TICKET_STATUS_LABEL } from "@/lib/tickets";
import type { TicketCategory, TicketStatus } from "@/lib/tickets";

export type TicketThreadMessage = {
  id: number;
  authorName: string;
  authorIsAdmin: boolean;
  isSelf: boolean;
  body: string;
  imageUrl: string | null;
  kind: "message" | "status_change";
  createdAt: Date;
};

export type TicketThreadData = {
  id: number;
  subject: string;
  category: string;
  status: string;
  ownerName: string;
  ownerEmail: string;
  assigneeName: string | null;
  createdAt: Date;
  lastMessageAt: Date;
  messages: TicketThreadMessage[];
};

export function TicketThread({
  ticket,
  statusControl,
}: {
  ticket: TicketThreadData;
  /** Optional slot shown at the top of the metadata panel; typically the
   *  TicketStatusControl so both admin and fighter get the status action
   *  without scrolling to the bottom. */
  statusControl?: React.ReactNode;
}) {
  const statusLabel =
    TICKET_STATUS_LABEL[ticket.status as TicketStatus] ?? ticket.status;
  const categoryLabel =
    TICKET_CATEGORY_LABEL[ticket.category as TicketCategory] ?? ticket.category;
  return (
    <div className="space-y-4">
      {/* Metadata panel */}
      <div className="bg-surface border border-border rounded-lg p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-[10px] tracking-wider text-gold uppercase">
            {categoryLabel}
          </span>
          <h2 className="font-display text-xl text-white tracking-wider">
            {ticket.subject}
          </h2>
        </div>

        {statusControl && <div>{statusControl}</div>}

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
          {!statusControl && (
            <div>
              <dt className="font-display text-[10px] tracking-wider text-gold uppercase">
                Status
              </dt>
              <dd className="text-white">{statusLabel}</dd>
            </div>
          )}
          <div>
            <dt className="font-display text-[10px] tracking-wider text-gold uppercase">
              Opened by
            </dt>
            <dd className="text-white">
              {ticket.ownerName}{" "}
              <span className="text-muted">&lt;{ticket.ownerEmail}&gt;</span>
            </dd>
          </div>
          <div>
            <dt className="font-display text-[10px] tracking-wider text-gold uppercase">
              Opened
            </dt>
            <dd className="text-white">
              {ticket.createdAt.toISOString().replace("T", " ").slice(0, 16)}
            </dd>
          </div>
          <div>
            <dt className="font-display text-[10px] tracking-wider text-gold uppercase">
              Last activity
            </dt>
            <dd className="text-white">
              {ticket.lastMessageAt
                .toISOString()
                .replace("T", " ")
                .slice(0, 16)}
            </dd>
          </div>
          {ticket.assigneeName && (
            <div className="sm:col-span-2">
              <dt className="font-display text-[10px] tracking-wider text-gold uppercase">
                Assigned admin
              </dt>
              <dd className="text-white">{ticket.assigneeName}</dd>
            </div>
          )}
        </dl>
      </div>

      {/* Message trail */}
      <ol className="space-y-3">
        {ticket.messages.map((m) => {
          if (m.kind === "status_change") {
            return (
              <li key={m.id} className="text-center">
                <p className="text-[11px] text-muted font-display tracking-wider uppercase">
                  — {m.body} · {m.createdAt.toISOString().slice(0, 10)} —
                </p>
              </li>
            );
          }
          return (
            <li
              key={m.id}
              className={`rounded-lg p-4 border ${
                m.isSelf
                  ? "bg-emerald/10 border-emerald/40 ml-0 sm:ml-12"
                  : "bg-surface border-border mr-0 sm:mr-12"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="font-display text-xs tracking-wider text-white">
                  {m.authorName}
                </span>
                {m.authorIsAdmin && (
                  <span className="text-[10px] font-display tracking-wider text-gold uppercase">
                    W.U.C.O staff
                  </span>
                )}
                <span className="text-[10px] text-muted">
                  {m.createdAt.toISOString().replace("T", " ").slice(0, 16)}
                </span>
              </div>
              <p className="text-sm text-white whitespace-pre-wrap break-words">
                {m.body}
              </p>
              {m.imageUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <a
                  href={m.imageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-3"
                >
                  <img
                    src={m.imageUrl}
                    alt="Attachment"
                    className="max-h-80 rounded border border-border"
                  />
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
