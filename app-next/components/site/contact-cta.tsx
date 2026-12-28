"use client";

import { useActionState } from "react";
import { submitContactForm, type ContactState } from "@/app/actions/contact";

const initial: ContactState = { ok: false, message: "" };

export function ContactCta() {
  const [state, action, pending] = useActionState(submitContactForm, initial);
  return (
    <section id="contact" className="bg-surface border-t border-border py-12 md:py-16">
      <div className="max-w-3xl mx-auto px-4 md:px-6">
        <div className="text-center mb-8">
          <p className="font-display text-[11px] tracking-[0.4em] text-gold uppercase mb-2">
            Get in touch
          </p>
          <h2 className="font-display text-3xl md:text-4xl text-white tracking-wider uppercase">
            Have a question?
          </h2>
          <p className="text-sm text-muted mt-3 max-w-xl mx-auto">
            Drop us a line and the WUCO Ireland team will get back to you. For
            club onboarding use the club enquiry form; for fighter sign-ups use
            the register page.
          </p>
        </div>
        {state.ok ? (
          <div
            role="status"
            aria-live="polite"
            className="border-2 border-emerald/60 bg-emerald/10 rounded-2xl p-6 text-center"
          >
            <p className="font-display text-xl text-white tracking-wider mb-2">
              Message sent
            </p>
            <p className="text-sm text-[#cfe3d8]">{state.message}</p>
          </div>
        ) : (
          <form action={action} className="space-y-4 bg-bg/60 border border-border rounded-2xl p-5 md:p-6">
            {state.message && !state.ok && (
              <p className="p-3 border border-red-500 bg-red-500/10 text-red-200 text-sm rounded-lg">
                {state.message}
              </p>
            )}
            <div className="grid gap-4 md:grid-cols-2">
              <Field name="name" label="Your name" required />
              <Field name="email" label="Email" type="email" required />
            </div>
            {/* Honeypot — hidden from real users. */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden
              className="hidden"
            />
            <label className="block">
              <span className="font-display text-xs tracking-wider text-gold uppercase mb-1.5 block">
                Message <span className="text-red-400 ml-1">*</span>
              </span>
              <textarea
                name="message"
                required
                minLength={10}
                maxLength={4000}
                rows={5}
                placeholder="How can we help?"
                className="w-full px-4 py-3 bg-bg border border-border rounded-lg text-white focus:border-gold outline-none"
              />
            </label>
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <p className="text-xs text-muted">
                Replies go to{" "}
                <span className="text-gold">info@wucoireland.ie</span>.
              </p>
              <button
                type="submit"
                disabled={pending}
                className="bg-gold text-bg px-6 py-3 font-display font-bold text-xs tracking-wider uppercase rounded-full hover:bg-gold-hi disabled:opacity-50"
              >
                {pending ? "Sending…" : "Send message →"}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

function Field({
  name,
  label,
  type = "text",
  required,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="font-display text-xs tracking-wider text-gold uppercase mb-1.5 block">
        {label} {required && <span className="text-red-400 ml-1">*</span>}
      </span>
      <input
        name={name}
        type={type}
        required={required}
        className="w-full px-4 py-3 bg-bg border border-border rounded-lg text-white focus:border-gold outline-none"
      />
    </label>
  );
}
