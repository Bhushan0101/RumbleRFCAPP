"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { signInAction, type AuthState } from "@/app/actions/auth";
import { PasswordInput } from "@/components/forms/password-input";
import { trackEvent } from "@/lib/analytics";

const initial: AuthState = { ok: false, message: "" };

export function SignInForm({ destination = "/portal" }: { destination?: string }) {
  const [state, action, pending] = useActionState(signInAction, initial);
  const router = useRouter();
  const attempted = useRef(false);
  useEffect(() => {
    // Successful server action redirects before this runs. This only records
    // anonymous failure categories, never submitted credentials.
    if (attempted.current && !state.ok && state.message) {
      trackEvent("login_failed", { error_category: "invalid_credentials" });
    }
  }, [state]);
  useEffect(() => {
    if (!state.ok) return;
    // The action only returns ok after NextAuth has accepted the credentials.
    // Emit this public conversion before moving into the excluded portal.
    trackEvent("login_completed", { login_method: "credentials" });
    const timer = window.setTimeout(() => router.push(destination), 0);
    return () => window.clearTimeout(timer);
  }, [destination, router, state.ok]);
  return (
    <form action={action} onSubmit={() => { attempted.current = true; }} className="space-y-4">
      {state.message && (
        <p className="p-3 border border-red-500 bg-red-500/10 text-red-200 text-sm">
          {state.message}
        </p>
      )}
      <label className="block">
        <span className="font-display text-xs tracking-wider text-gold uppercase block mb-1.5">
          Email
        </span>
        <input
          name="email"
          type="email"
          required
          className="w-full px-4 py-3 bg-bg border border-border text-white focus:border-gold outline-none"
        />
      </label>
      <label className="block">
        <span className="font-display text-xs tracking-wider text-gold uppercase block mb-1.5">
          Password
        </span>
        <PasswordInput
          name="password"
          required
          autoComplete="current-password"
          className="w-full px-4 py-3 pr-12 bg-bg border border-border text-white focus:border-gold outline-none"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="w-full bg-gold text-bg py-3.5 font-display font-bold text-xs tracking-wider uppercase hover:bg-gold-hi disabled:opacity-50"
      >
        {pending ? "Signing in…" : "Sign in →"}
      </button>
    </form>
  );
}
