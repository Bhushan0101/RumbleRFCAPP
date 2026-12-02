"use client";

import { useActionState, useState } from "react";
import {
  adminUpdateGym,
  type AdminGymUpdateState,
} from "@/app/actions/admin-gym";

export type EditableGym = {
  id: number;
  name: string;
  slug: string | null;
  city: string;
  county: string;
  addressLine1: string;
  eircode: string;
  phone: string;
  website: string;
  contactEmail: string;
  revolutHandle: string;
  disciplines: string;
  about: string;
  logoUrl: string | null;
  heroUrl: string | null;
};

const initial: AdminGymUpdateState = { ok: false, message: "" };

export function EditClubModalButton({ gym }: { gym: EditableGym }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(adminUpdateGym, initial);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="bg-gold text-bg px-3 py-1.5 font-display text-xs tracking-wider hover:bg-gold-hi rounded"
      >
        Edit club
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/70 overflow-y-auto"
          onClick={() => setOpen(false)}
        >
          <div className="min-h-full flex items-start justify-center py-10 px-4">
            <div
              className="bg-surface border border-border rounded-xl max-w-3xl w-full p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-xl text-white tracking-wider">
                  Edit · {gym.name}
                </h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="text-xs text-muted hover:text-white"
                >
                  Close ✕
                </button>
              </div>

              {state.message && (
                <p
                  className={`mb-3 text-xs ${
                    state.ok ? "text-emerald-300" : "text-red-300"
                  }`}
                >
                  {state.message}
                </p>
              )}

              <form action={formAction} className="space-y-4">
                <input type="hidden" name="gym_id" value={gym.id} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Club name" name="name" defaultValue={gym.name} required />
                  <Field label="URL slug" name="slug" defaultValue={gym.slug ?? ""} />
                  <Field label="City" name="city" defaultValue={gym.city} />
                  <Field label="County" name="county" defaultValue={gym.county} />
                  <Field label="Address line" name="addressLine1" defaultValue={gym.addressLine1} />
                  <Field label="Eircode" name="eircode" defaultValue={gym.eircode} />
                  <Field label="Phone" name="phone" defaultValue={gym.phone} />
                  <Field label="Website" name="website" defaultValue={gym.website} />
                  <Field label="Contact email" name="contactEmail" defaultValue={gym.contactEmail} />
                  <Field label="Revolut handle" name="revolutHandle" defaultValue={gym.revolutHandle} />
                  <Field label="Disciplines (CSV)" name="disciplines" defaultValue={gym.disciplines} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Logo URL" name="logoUrl" defaultValue={gym.logoUrl ?? ""} />
                  <Field label="Hero image URL" name="heroUrl" defaultValue={gym.heroUrl ?? ""} />
                </div>
                <label className="block">
                  <span className="font-display text-[10px] tracking-wider text-gold uppercase block mb-1">
                    About
                  </span>
                  <textarea
                    name="about"
                    defaultValue={gym.about}
                    rows={4}
                    maxLength={4000}
                    className="w-full px-3 py-2.5 bg-bg border border-border text-white text-sm rounded"
                  />
                </label>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="border border-border text-white px-4 py-2 font-display text-xs tracking-wider rounded"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={pending}
                    className="bg-gold text-bg px-4 py-2 font-display text-xs tracking-wider hover:bg-gold-hi rounded disabled:opacity-60"
                  >
                    {pending ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Field({
  label,
  name,
  defaultValue,
  required,
}: {
  label: string;
  name: string;
  defaultValue: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="font-display text-[10px] tracking-wider text-gold uppercase block mb-1">
        {label}
      </span>
      <input
        name={name}
        defaultValue={defaultValue}
        required={required}
        className="w-full px-3 py-2 bg-bg border border-border text-white text-sm rounded focus:border-gold outline-none"
      />
    </label>
  );
}
