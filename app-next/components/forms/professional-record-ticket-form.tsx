"use client";

import { useActionState } from "react";
import {
  createProfessionalRecordTicket,
  type TicketActionState,
} from "@/app/actions/tickets";

const initialState: TicketActionState = { ok: false, message: "" };

export type ProfessionalRecordOption = {
  martialArt: string;
  martialArtName: string;
  classCode: string;
  amateurRecord: string;
};

export function ProfessionalRecordTicketForm({
  disciplines,
}: {
  disciplines: ProfessionalRecordOption[];
}) {
  const [state, action, pending] = useActionState(createProfessionalRecordTicket, initialState);

  return (
    <form action={action} className="space-y-5 bg-surface border border-border rounded-xl p-5 md:p-6">
      {state.message && (
        <p className={`p-3 text-sm border ${state.ok ? "border-emerald/40 text-emerald" : "border-red-400/40 text-red-300"}`}>
          {state.message}
        </p>
      )}
      <label className="block">
        <span className="font-display text-xs tracking-wider text-gold uppercase block mb-1.5">Discipline</span>
        <select name="martial_art" className="w-full px-4 py-3 bg-bg border border-border text-white focus:border-gold outline-none">
          {disciplines.map((discipline) => (
            <option key={discipline.martialArt} value={discipline.martialArt}>
              {discipline.martialArtName} · {discipline.classCode} Class · amateur {discipline.amateurRecord}
            </option>
          ))}
        </select>
      </label>
      <div>
        <p className="font-display text-xs tracking-wider text-gold uppercase mb-2">Professional record (W–L–D)</p>
        <div className="grid grid-cols-3 gap-3">
          <RecordInput name="pro_wins" label="Wins" />
          <RecordInput name="pro_losses" label="Losses" />
          <RecordInput name="pro_draws" label="Draws" />
        </div>
      </div>
      <p className="text-xs text-muted">Your request is sent to W.U.C.O for review before the record is displayed.</p>
      <button type="submit" disabled={pending} className="bg-gold text-bg px-5 py-3 font-display font-bold text-xs tracking-wider uppercase hover:bg-gold-hi disabled:opacity-50">
        {pending ? "Sending request…" : "Create record-update ticket →"}
      </button>
    </form>
  );
}

function RecordInput({ name, label }: { name: string; label: string }) {
  return (
    <label className="block">
      <span className="block text-[10px] font-display tracking-wider text-gold uppercase mb-1">{label}</span>
      <input name={name} type="number" min={0} max={999} defaultValue={0} required className="w-full px-3 py-2.5 bg-bg border border-border text-white focus:border-gold outline-none" />
    </label>
  );
}
