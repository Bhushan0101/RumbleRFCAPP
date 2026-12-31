"use client";

import { useActionState, useState } from "react";
import { updatePendingApplication, type ProfileState } from "@/app/actions/profile";
import { AdminMartialArtClassFields, type InitialDiscipline } from "@/components/forms/admin-martial-art-class-fields";

const initialState: ProfileState = { ok: false, message: "" };

export function PendingApplicationEditForm({
  athlete,
  gyms,
  initialGymChoice,
}: {
  athlete: {
    name: string; gender: string; division: string; customWeight: string; country: string;
    dateOfBirth: string; pendingGymName: string; disciplines: InitialDiscipline[];
  };
  gyms: Array<{ id: number; name: string; city: string }>;
  initialGymChoice: string;
}) {
  const [state, action, pending] = useActionState(updatePendingApplication, initialState);
  const [gymChoice, setGymChoice] = useState(initialGymChoice);
  const [gymName, setGymName] = useState(athlete.pendingGymName);

  return (
    <form action={action} className="space-y-5 bg-surface border border-border rounded-2xl p-5 md:p-6">
      {state.message && (
        <p className={`p-3 rounded-lg border text-sm ${state.ok ? "border-emerald/50 bg-emerald/10 text-white" : "border-red-500/50 bg-red-500/10 text-red-200"}`}>
          {state.message}
        </p>
      )}
      <p className="text-sm text-muted">Make any corrections below before W.U.C.O reviews your application.</p>
      <label className="block">
        <span className="font-display text-[10px] tracking-wider text-gold uppercase">Full name</span>
        <input name="name" required maxLength={120} defaultValue={athlete.name} className="w-full mt-1 px-3 py-2.5 bg-bg border border-border text-white" />
      </label>
      <label className="block">
        <span className="font-display text-[10px] tracking-wider text-gold uppercase">Country</span>
        <input name="country" required maxLength={60} defaultValue={athlete.country} className="w-full mt-1 px-3 py-2.5 bg-bg border border-border text-white" />
      </label>
      <label className="block">
        <span className="font-display text-[10px] tracking-wider text-gold uppercase">Date of birth</span>
        <input name="date_of_birth" type="date" required defaultValue={athlete.dateOfBirth} className="w-full mt-1 px-3 py-2.5 bg-bg border border-border text-white" />
      </label>

      <div>
        <label className="block">
          <span className="font-display text-[10px] tracking-wider text-gold uppercase">Your gym</span>
          <select name="gym_choice" value={gymChoice} onChange={(event) => setGymChoice(event.target.value)} required className="w-full mt-1 px-3 py-2.5 bg-bg border border-border text-white">
            <option value="">— pick your gym —</option>
            {gyms.map((gym) => <option key={gym.id} value={gym.id}>{gym.name}{gym.city ? ` · ${gym.city}` : ""}</option>)}
            <option value="new">My gym isn&apos;t listed…</option>
          </select>
        </label>
      </div>
      {gymChoice === "new" && (
        <label className="block">
          <span className="font-display text-[10px] tracking-wider text-gold uppercase">Gym name</span>
          <input name="gym_name_new" required maxLength={200} value={gymName} onChange={(event) => setGymName(event.target.value)} className="w-full mt-1 px-3 py-2.5 bg-bg border border-border text-white" />
        </label>
      )}
      {gymChoice !== "new" && <input type="hidden" name="gym_name_new" value="" />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <AdminMartialArtClassFields
          initialGender={athlete.gender}
          initialDivision={athlete.division}
          initialCustomWeight={athlete.customWeight}
          initialDisciplines={athlete.disciplines}
        />
      </div>
      <button type="submit" disabled={pending} className="bg-gold text-bg px-6 py-3 font-display font-bold text-xs tracking-wider uppercase hover:bg-gold-hi disabled:opacity-50 rounded-full">
        {pending ? "Saving…" : "Save application changes →"}
      </button>
    </form>
  );
}
