"use client";

import * as React from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  updateFighter,
  type UpdateFighterState,
} from "@/app/actions/admin-editor";
import { AdminMartialArtClassFields } from "@/components/forms/admin-martial-art-class-fields";

const initialState: UpdateFighterState = { ok: false, message: "" };

export type FighterEditInitial = {
  athleteId: number;
  athlete: {
    name: string;
    nickname: string;
    dateOfBirth: string;
    country: string;
    portraitUrl: string | null;
    gender: string | null;
    division: string | null;
    customWeight: string;
    biography: string | null;
    instagramHandle: string;
    facebookUrl: string;
    tiktokHandle: string;
    declaredWins: number;
    declaredLosses: number;
    declaredDraws: number;
    disciplines: {
      martialArt: string;
      classCode: string | null;
      wins: number;
      losses: number;
      draws: number;
      proWins: number;
      proLosses: number;
      proDraws: number;
      isPrimary: number;
    }[];
  };
  approvalStatus: string;
  reviewNote: string;
  gymId: number | null;
  coachId: number | null;
  hasInjuries: number;
  injuriesDetails: string;
};

export type ClubOption = { id: number; name: string };
export type CoachOption = { id: number; name: string };

export function FighterEditModal({
  fighter,
  clubs,
  coaches,
  showApprovalControls = true,
}: {
  fighter: FighterEditInitial;
  clubs: ClubOption[];
  coaches: CoachOption[];
  /** Pending applications are reviewed in the outer card, not this editor. */
  showApprovalControls?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [state, action, pending] = useActionState(updateFighter, initialState);
  // Remount the form whenever the fighter row re-renders with fresh data (post
  // revalidate), so defaultValue inputs pick up the new values on reopen.
  const formKey = `${fighter.athleteId}:${fighter.athlete.name}:${fighter.athlete.dateOfBirth}:${fighter.athlete.declaredWins}:${fighter.athlete.declaredLosses}:${fighter.athlete.declaredDraws}:${fighter.approvalStatus}`;

  // Close on Escape.
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Lock body scroll while the modal is open so the backdrop can't slide away.
  React.useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="bg-gold text-bg px-3 py-1.5 font-display font-bold text-[10px] tracking-wider uppercase rounded-full hover:bg-gold-hi"
      >
        Edit fighter →
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-3 md:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="bg-surface border border-gold/40 rounded-2xl w-full max-w-3xl max-h-[88vh] flex flex-col shadow-2xl">
            <div className="flex items-start justify-between px-5 py-4 border-b border-border bg-surface rounded-t-2xl">
              <div>
                <p className="font-display text-[10px] tracking-wider text-gold uppercase">
                  Admin
                </p>
                <h2 className="font-display text-xl text-white tracking-wider">
                  Edit {fighter.athlete.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-muted hover:text-white text-2xl leading-none"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="flex-1 relative overflow-hidden flex flex-col">
              <form
                key={formKey}
                action={action}
                className="flex-1 overflow-y-auto p-5"
                id="fighter-edit-form"
              >
              <input
                type="hidden"
                name="athlete_id"
                value={fighter.athleteId}
              />

              <div className="space-y-4">
                {/* Approval decisions remain in the outer review card for pending applications. */}
                {showApprovalControls && <Fieldset legend="Decision">
                  <Row>
                    <Field label="Status">
                      <select
                        name="approval_status"
                        defaultValue={fighter.approvalStatus}
                        className="w-full mt-1 px-3 py-2 bg-bg border border-border text-white text-sm"
                      >
                        <option value="approved">Approved</option>
                        <option value="suspended">Suspended</option>
                        <option value="rejected">Rejected</option>
                        <option value="pending_approval">
                          Return to pending
                        </option>
                      </select>
                    </Field>
                    <Field label="Admin note">
                      <textarea
                        name="review_note"
                        rows={2}
                        defaultValue={fighter.reviewNote}
                        className="w-full mt-1 px-3 py-2 bg-bg border border-border text-white text-sm"
                      />
                    </Field>
                  </Row>
                </Fieldset>}

                {/* Identity */}
                <Fieldset legend="Identity">
                  <Row>
                    <Input label="Full name" name="name" defaultValue={fighter.athlete.name} />
                    <Input label="Nickname" name="nickname" defaultValue={fighter.athlete.nickname} />
                  </Row>
                  <Row>
                    <Input
                      label="Date of birth (YYYY-MM-DD)"
                      name="date_of_birth"
                      defaultValue={fighter.athlete.dateOfBirth}
                    />
                    <Input label="Country" name="country" defaultValue={fighter.athlete.country} />
                  </Row>
                </Fieldset>

                {/* Portrait */}
                <Fieldset legend="Portrait">
                  <div className="flex items-center gap-3">
                    <div className="size-16 rounded bg-surface-3 overflow-hidden grid place-items-center shrink-0">
                      {fighter.athlete.portraitUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={fighter.athlete.portraitUrl}
                          alt={fighter.athlete.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-muted/60 text-xs">none</span>
                      )}
                    </div>
                    <input
                      type="file"
                      name="portrait"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="text-xs text-muted"
                    />
                  </div>
                </Fieldset>

                {/* Club & coach */}
                <Fieldset legend="Club & coach">
                  <Row>
                    <Field label="Club">
                      <select
                        name="gym_id"
                        defaultValue={fighter.gymId ? String(fighter.gymId) : ""}
                        className="w-full mt-1 px-3 py-2 bg-bg border border-border text-white text-sm"
                      >
                        <option value="">— No club —</option>
                        {clubs.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Coach">
                      <select
                        name="coach_id"
                        defaultValue={fighter.coachId ? String(fighter.coachId) : ""}
                        className="w-full mt-1 px-3 py-2 bg-bg border border-border text-white text-sm"
                      >
                        <option value="">— No coach —</option>
                        {coaches.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </Row>
                </Fieldset>

                {/* Disciplines + division — full width (wide picker inside) */}
                <div className="lg:col-span-2">
                  <Fieldset legend="Disciplines & record">
                    <AdminMartialArtClassFields
                      initialGender={fighter.athlete.gender ?? ""}
                      initialDivision={fighter.athlete.division ?? ""}
                      initialCustomWeight={fighter.athlete.customWeight ?? ""}
                      initialDisciplines={fighter.athlete.disciplines}
                    />
                    <Row>
                      <Input
                        label="Declared wins (self-reported)"
                        name="declared_wins"
                        type="number"
                        defaultValue={String(fighter.athlete.declaredWins)}
                      />
                      <Input
                        label="Declared losses"
                        name="declared_losses"
                        type="number"
                        defaultValue={String(fighter.athlete.declaredLosses)}
                      />
                      <Input
                        label="Declared draws"
                        name="declared_draws"
                        type="number"
                        defaultValue={String(fighter.athlete.declaredDraws)}
                      />
                    </Row>
                  </Fieldset>
                </div>

                {/* Socials */}
                <Fieldset legend="Social handles">
                  <Row>
                    <Input
                      label="Instagram handle"
                      name="instagram_handle"
                      defaultValue={fighter.athlete.instagramHandle}
                    />
                    <Input
                      label="TikTok handle"
                      name="tiktok_handle"
                      defaultValue={fighter.athlete.tiktokHandle}
                    />
                  </Row>
                  <Row>
                    <Input
                      label="Facebook URL"
                      name="facebook_url"
                      defaultValue={fighter.athlete.facebookUrl}
                    />
                  </Row>
                </Fieldset>

                {/* Injuries */}
                <Fieldset legend="Injuries">
                  <label className="flex items-center gap-2 text-xs text-white">
                    <input
                      type="checkbox"
                      name="has_injuries"
                      value="1"
                      defaultChecked={fighter.hasInjuries === 1}
                    />
                    Has declared injuries
                  </label>
                  <Field label="Injury details">
                    <textarea
                      name="injuries_details"
                      rows={2}
                      defaultValue={fighter.injuriesDetails}
                      className="w-full mt-1 px-3 py-2 bg-bg border border-border text-white text-sm"
                    />
                  </Field>
                </Fieldset>

                {/* Biography — full width */}
                <div className="lg:col-span-2">
                  <Fieldset legend="Biography">
                    <textarea
                      name="biography"
                      rows={4}
                      defaultValue={fighter.athlete.biography ?? ""}
                      className="w-full mt-1 px-3 py-2 bg-bg border border-border text-white text-sm"
                    />
                  </Fieldset>
                </div>
              </div>
            </form>
              {pending && (
                <div
                  className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-10"
                  aria-live="polite"
                  aria-busy="true"
                >
                  <div className="flex flex-col items-center gap-3 bg-surface border border-gold/40 rounded-xl px-6 py-5">
                    <svg
                      className="size-8 animate-spin text-gold"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <circle
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                        className="opacity-25"
                      />
                      <path
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                        className="opacity-75"
                      />
                    </svg>
                    <p className="font-display text-xs tracking-wider text-gold uppercase">
                      Updating…
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-border bg-surface rounded-b-2xl">
              <p
                className={`text-xs min-h-[1rem] ${
                  state.ok
                    ? "text-emerald-300"
                    : state.message
                      ? "text-red-300"
                      : "text-muted"
                }`}
                role="status"
                aria-live="polite"
              >
                {state.message}
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="border border-border text-white px-4 py-2 font-display text-xs tracking-wider hover:border-gold rounded-full"
                >
                  Cancel
                </button>
                <SaveButton />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{children}</div>;
}

function Fieldset({
  legend,
  children,
}: {
  legend: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="space-y-2 border-t border-border pt-3">
      <legend className="font-display text-[10px] tracking-wider text-gold uppercase">
        {legend}
      </legend>
      {children}
    </fieldset>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="font-display text-[10px] tracking-wider text-gold uppercase">
        {label}
      </span>
      {children}
    </label>
  );
}

function Input({
  label,
  name,
  defaultValue,
  type = "text",
}: {
  label: string;
  name: string;
  defaultValue: string;
  type?: string;
}) {
  return (
    <Field label={label}>
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        onFocus={
          type === "number"
            ? (e) => e.currentTarget.select()
            : undefined
        }
        className="w-full mt-1 px-3 py-2 bg-bg border border-border text-white text-sm"
      />
    </Field>
  );
}

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      form="fighter-edit-form"
      disabled={pending}
      className="bg-emerald text-white px-4 py-2 font-display text-xs tracking-wider hover:bg-emerald-hi rounded-full disabled:opacity-70 inline-flex items-center gap-2"
    >
      {pending && (
        <svg
          className="size-3 animate-spin"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
            className="opacity-25"
          />
          <path
            fill="currentColor"
            d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
            className="opacity-75"
          />
        </svg>
      )}
      {pending ? "Saving…" : "Save changes →"}
    </button>
  );
}
