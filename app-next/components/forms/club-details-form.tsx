"use client";

import { useActionState } from "react";
import {
  updateClubDetails,
  type ClubFlowState,
} from "@/app/actions/club";

const initial: ClubFlowState = { ok: false, message: "" };

export type ClubRecord = {
  name: string;
  about: string;
  city: string;
  county: string;
  addressLine1: string;
  eircode: string;
  phone: string;
  website: string;
  contactEmail: string;
  revolutHandle: string;
  disciplines: string;
  socialLinks: string;
  logoUrl: string | null;
  heroUrl: string | null;
};

export function ClubDetailsForm({ gym }: { gym: ClubRecord }) {
  const [state, formAction, pending] = useActionState(updateClubDetails, initial);

  return (
    <form action={formAction} encType="multipart/form-data" className="space-y-5">
      {state.message && (
        <p className={state.ok ? "text-emerald-300 text-sm" : "text-red-300 text-sm"}>
          {state.message}
        </p>
      )}

      <section className="bg-surface border border-border rounded-xl p-5 space-y-4">
        <h3 className="font-display text-base text-gold tracking-wider uppercase">
          Visual identity
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <ImagePicker
            label="Club logo"
            name="logo_file"
            removeName="remove_logo"
            currentUrl={gym.logoUrl}
            hint="Square, PNG or JPG. Max 10 MB."
          />
          <ImagePicker
            label="Hero image"
            name="hero_file"
            removeName="remove_hero"
            currentUrl={gym.heroUrl}
            hint="Wide image shown on your club page banner. Max 10 MB."
          />
        </div>
      </section>

      <section className="bg-surface border border-border rounded-xl p-5 space-y-4">
        <h3 className="font-display text-base text-gold tracking-wider uppercase">
          Club details
        </h3>
        <Field label="Club name" name="name" defaultValue={gym.name} required />
        <label className="block">
          <Label text="About" />
          <textarea
            name="about"
            defaultValue={gym.about}
            rows={5}
            maxLength={4000}
            placeholder="A short paragraph introducing your club."
            className="w-full px-3 py-2.5 bg-bg border border-border text-white text-sm rounded focus:border-gold outline-none"
          />
        </label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="City" name="city" defaultValue={gym.city} />
          <Field label="County" name="county" defaultValue={gym.county} />
          <Field label="Street address" name="addressLine1" defaultValue={gym.addressLine1} />
          <Field label="Eircode" name="eircode" defaultValue={gym.eircode} />
          <Field label="Phone" name="phone" defaultValue={gym.phone} />
          <Field label="Website" name="website" defaultValue={gym.website} />
          <Field label="Contact email" name="contactEmail" defaultValue={gym.contactEmail} />
          <Field label="Revolut handle" name="revolutHandle" defaultValue={gym.revolutHandle} />
          <Field
            label="Disciplines (comma-separated)"
            name="disciplines"
            defaultValue={gym.disciplines}
          />
        </div>
        <label className="block">
          <Label text="Social links (one per line)" />
          <textarea
            name="socialLinks"
            defaultValue={gym.socialLinks}
            rows={3}
            maxLength={1000}
            className="w-full px-3 py-2.5 bg-bg border border-border text-white text-sm rounded focus:border-gold outline-none"
          />
        </label>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="bg-gold text-bg px-5 py-2.5 font-display text-xs tracking-wider hover:bg-gold-hi rounded disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save club details"}
        </button>
      </div>
    </form>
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
      <Label text={label} required={required} />
      <input
        name={name}
        defaultValue={defaultValue}
        required={required}
        className="w-full px-3 py-2 bg-bg border border-border text-white text-sm rounded focus:border-gold outline-none"
      />
    </label>
  );
}

function Label({ text, required }: { text: string; required?: boolean }) {
  return (
    <span className="font-display text-[10px] tracking-wider text-gold uppercase block mb-1">
      {text}
      {required && <span className="text-red-400 ml-1">*</span>}
    </span>
  );
}

function ImagePicker({
  label,
  name,
  removeName,
  currentUrl,
  hint,
}: {
  label: string;
  name: string;
  removeName: string;
  currentUrl: string | null;
  hint: string;
}) {
  return (
    <div className="space-y-2">
      <Label text={label} />
      {currentUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={currentUrl}
          alt=""
          className="w-full max-h-40 object-contain border border-border rounded bg-black/40 p-2"
        />
      ) : (
        <div className="w-full h-24 grid place-items-center border border-dashed border-border rounded text-[11px] text-muted">
          No image yet
        </div>
      )}
      <input
        name={name}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="block w-full text-xs text-muted file:mr-3 file:py-1.5 file:px-3 file:border-0 file:bg-gold file:text-bg file:font-display file:text-xs file:tracking-wider file:rounded file:cursor-pointer"
      />
      <p className="text-[10px] text-muted">{hint}</p>
      {currentUrl && (
        <label className="inline-flex items-center gap-2 text-xs text-red-200">
          <input type="checkbox" name={removeName} value="1" className="accent-red-500" />
          Remove current image
        </label>
      )}
    </div>
  );
}
