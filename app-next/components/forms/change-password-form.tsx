"use client";

import * as React from "react";
import { useActionState } from "react";
import {
  changePassword,
  type ChangePasswordState,
} from "@/app/actions/account";

const initial: ChangePasswordState = { ok: false, message: "" };

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePassword, initial);
  const formRef = React.useRef<HTMLFormElement>(null);

  // Clear the fields after a successful change.
  React.useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state.ok, state.message]);

  return (
    <form
      ref={formRef}
      action={action}
      className="space-y-4 bg-surface border border-border rounded-2xl p-6 max-w-lg"
    >
      <Field
        name="current_password"
        label="Current password"
        type="password"
        required
        autoComplete="current-password"
      />
      <Field
        name="new_password"
        label="New password"
        type="password"
        required
        autoComplete="new-password"
        hint="At least 12 characters with upper + lower case, a number and a symbol."
      />
      <Field
        name="confirm_password"
        label="Confirm new password"
        type="password"
        required
        autoComplete="new-password"
      />
      {state.message && (
        <p
          className={`text-xs ${state.ok ? "text-emerald-300" : "text-red-400"}`}
          role={state.ok ? "status" : "alert"}
        >
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="bg-emerald text-white px-6 py-3 font-display font-bold text-xs tracking-wider rounded-full disabled:opacity-50"
      >
        {pending ? "Saving…" : "Update password"}
      </button>
    </form>
  );
}

function Field({
  name,
  label,
  type,
  required,
  autoComplete,
  hint,
}: {
  name: string;
  label: string;
  type: string;
  required?: boolean;
  autoComplete?: string;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs text-gold tracking-wider uppercase mb-1.5 block">
        {label}
        {required && <span className="text-red-400 ml-1">*</span>}
      </span>
      <input
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        className="w-full px-4 py-3 bg-bg border border-border text-white rounded-lg focus:border-gold outline-none"
      />
      {hint && <span className="text-xs text-muted mt-1 block">{hint}</span>}
    </label>
  );
}
