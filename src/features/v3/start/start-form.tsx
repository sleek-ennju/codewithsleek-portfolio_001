"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";

import { Arrow } from "../ui/arrow";
import { submitEnquiry } from "./actions";
import { NEEDS, TIMELINES, type EnquiryState, type EnquiryValues } from "./schema";

const empty: EnquiryValues = { name: "", email: "", company: "", needs: [], budget: "", timeline: "", message: "" };

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p className="field-error" id={id}>
      {errors[0]}
    </p>
  );
}

export function StartForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState<EnquiryState, FormData>(submitEnquiry, {});
  const started = useRef<HTMLInputElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const summary = useRef<HTMLParagraphElement>(null);
  const v = state.values ?? empty;
  const e = state.errors ?? {};

  // the timing check starts when the form is on screen, not when the server rendered it
  useEffect(() => {
    if (started.current) started.current.value = String(Date.now());
  }, [state]);
  useEffect(() => {
    if (state.status === "success") done.current?.focus();
    else if (state.status === "error") summary.current?.focus();
  }, [state]);

  if (state.status === "success") {
    return (
      <div className="start-done" role="status">
        <h2 ref={done} tabIndex={-1}>
          Thanks{state.name ? `, ${state.name}` : ""}. Your message is with us.
        </h2>
        <p>
          We usually reply within two working days, to <strong>{state.email}</strong>. If it is urgent, email{" "}
          <a href={`mailto:${email}`}>{email}</a>.
        </p>
      </div>
    );
  }

  const invalid = (k: keyof EnquiryValues) => (e[k]?.length ? true : undefined);
  const described = (k: keyof EnquiryValues, hint?: string) =>
    [hint, e[k]?.length ? `${k}-error` : null].filter(Boolean).join(" ") || undefined;

  return (
    // key: React resets uncontrolled inputs after an action; remounting with the echoed values restores them
    <form className="start-form" action={action} key={JSON.stringify(v)} noValidate>
      {state.status === "error" && (
        <p className="form-summary" role="alert" ref={summary} tabIndex={-1}>
          {state.message}
        </p>
      )}

      <div className="field-row">
        <div className="field">
          <label htmlFor="name">Your name</label>
          <input id="name" name="name" autoComplete="name" defaultValue={v.name} required aria-invalid={invalid("name")} aria-describedby={described("name")} />
          <FieldError id="name-error" errors={e.name} />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            defaultValue={v.email}
            required
            aria-invalid={invalid("email")}
            aria-describedby={described("email")}
          />
          <FieldError id="email-error" errors={e.email} />
        </div>
      </div>

      <div className="field">
        <label htmlFor="company">
          Business name <span className="optional">optional</span>
        </label>
        <input id="company" name="company" autoComplete="organization" defaultValue={v.company} aria-invalid={invalid("company")} aria-describedby={described("company")} />
        <FieldError id="company-error" errors={e.company} />
      </div>

      <fieldset className="field" aria-invalid={invalid("needs")} aria-describedby={described("needs")}>
        <legend>What do you need?</legend>
        <div className="choice-chips">
          {NEEDS.map((n) => (
            <label key={n} className="chip-choice">
              <input type="checkbox" name="needs" value={n} defaultChecked={v.needs.includes(n)} />
              <span>{n}</span>
            </label>
          ))}
        </div>
        <FieldError id="needs-error" errors={e.needs} />
      </fieldset>

      <div className="field-row">
        <div className="field">
          <label htmlFor="budget">
            Rough budget <span className="optional">optional</span>
          </label>
          <input id="budget" name="budget" defaultValue={v.budget} placeholder="A range is fine" aria-invalid={invalid("budget")} aria-describedby={described("budget")} />
          <FieldError id="budget-error" errors={e.budget} />
        </div>
        <fieldset className="field">
          <legend>
            When would you like to start? <span className="optional">optional</span>
          </legend>
          <div className="choice-chips">
            {TIMELINES.map((t) => (
              <label key={t} className="chip-choice">
                <input type="radio" name="timeline" value={t} defaultChecked={v.timeline === t} />
                <span>{t}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="field">
        <label htmlFor="message">Tell us about the business and the project</label>
        <p className="hint" id="message-hint">
          What you do, who your customers are, and what the new site or system should achieve.
        </p>
        <textarea
          id="message"
          name="message"
          rows={6}
          defaultValue={v.message}
          required
          aria-invalid={invalid("message")}
          aria-describedby={described("message", "message-hint")}
        />
        <FieldError id="message-error" errors={e.message} />
      </div>

      {/* spam checks: a field people never see (display:none, so browser autofill skips it) and a fill timer */}
      <div style={{ display: "none" }} aria-hidden="true">
        <label htmlFor="fax">Fax</label>
        <input id="fax" name="fax" tabIndex={-1} autoComplete="off" />
      </div>
      <input type="hidden" name="started" ref={started} defaultValue="" />

      <div className="form-foot">
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Sending…" : "Send your enquiry"}
          {!pending && <Arrow />}
        </button>
        <p className="hint">
          We use your details only to reply. See our <Link href="/privacy">privacy notice</Link>.
        </p>
      </div>
    </form>
  );
}
