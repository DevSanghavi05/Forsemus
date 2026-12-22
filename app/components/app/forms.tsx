"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/actions";

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

export function Submit({ children, pending, className = "ng-btn", disabled, ...rest }: { children: ReactNode; pending?: string; className?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending: busy } = useFormStatus();
  return (
    <button type="submit" className={className} {...rest} disabled={busy || disabled} aria-busy={busy}>
      {busy ? (pending ?? "Working…") : children}
    </button>
  );
}

export function Notice({ state }: { state: FormState }) {
  if (!state?.error && !state?.ok) return null;
  return (
    <p className={state.error ? "fa-msg fa-msg-err" : "fa-msg fa-msg-ok"} role={state.error ? "alert" : "status"}>
      {state.error ?? state.ok}
    </p>
  );
}

/* A server-action form whose fields are rendered by the server; this only adds the result message. */
export function ActionForm({ action, children, className, hidden }: { action: Action; children: ReactNode; className?: string; hidden?: Record<string, string> }) {
  const [state, run] = useActionState(action, null);
  return (
    <form action={run} className={className}>
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      <Notice state={state} />
    </form>
  );
}

export function SignInForm({ sendCode, verifyCode, next }: { sendCode: Action; verifyCode: Action; next: string | null }) {
  const [sent, send] = useActionState(sendCode, null);
  const [checked, check] = useActionState(verifyCode, null);
  const [restart, setRestart] = useState(0);
  const step = sent?.step === "code" && restart === 0 ? "code" : "email";
  const codeRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (step === "code") codeRef.current?.focus(); }, [step, sent]);

  if (step === "email") {
    return (
      <form action={fd => { setRestart(0); send(fd); }} className="fa-form" key={`e${restart}`}>
        <label className="fa-field">
          <span>School email</span>
          <input name="email" type="email" autoComplete="email" inputMode="email" required placeholder="name@yourschool.org" defaultValue={sent?.email} />
        </label>
        <Submit pending="Sending…">Email me a code</Submit>
        <Notice state={sent} />
        <p className="fa-fine">Use your school address if you have one. It verifies your school instantly.</p>
      </form>
    );
  }

  return (
    <form action={check} className="fa-form">
      <input type="hidden" name="email" value={sent!.email} />
      {next && <input type="hidden" name="next" value={next} />}
      <p className="fa-lead">We sent a six-digit code to <b>{sent!.email}</b>. It works for 10 minutes.</p>
      {sent?.devCode && (
        <p className="fa-msg fa-msg-dev">Email is not set up on this machine, so here is the code: <b>{sent.devCode}</b></p>
      )}
      <label className="fa-field">
        <span>Code</span>
        <input ref={codeRef} name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required placeholder="000000" className="fa-code" />
      </label>
      <Submit pending="Checking…">Sign in</Submit>
      <Notice state={checked} />
      <p className="fa-fine">
        Wrong address or no email?{" "}
        <button type="button" className="ng-link fa-linkbtn" onClick={() => setRestart(n => n + 1)}>Start again</button>
      </p>
    </form>
  );
}

export function SchoolForm({ action, countries, email, domain, domainUsable, schoolDomain, next }: {
  action: Action; countries: [string, string][]; email: string; domain: string; domainUsable: boolean; schoolDomain: boolean; next: string | null;
}) {
  const [state, run] = useActionState(action, null);
  const [method, setMethod] = useState<"domain" | "code">(domainUsable ? "domain" : "code");
  const [country, setCountry] = useState("US");
  return (
    <form action={run} className="fa-form fa-form-wide">
      {next && <input type="hidden" name="next" value={next} />}
      <fieldset className="fa-group">
        <legend>You</legend>
        <div className="fa-two">
          <label className="fa-field"><span>Your name</span><input name="person" autoComplete="name" required maxLength={80} placeholder="Priya Shah" /></label>
          <label className="fa-field"><span>Your role</span><input name="role" required maxLength={60} placeholder="Teacher, parent or principal" list="fa-roles" /></label>
          <datalist id="fa-roles"><option value="Teacher" /><option value="Principal" /><option value="Administrator" /><option value="Parent" /></datalist>
        </div>
      </fieldset>

      <fieldset className="fa-group">
        <legend>Your school</legend>
        <label className="fa-field"><span>School name</span><input name="name" required maxLength={120} placeholder="Lincoln Elementary School" /></label>
        <div className="fa-two">
          <label className="fa-field">
            <span>Country</span>
            <select name="country" value={country} onChange={e => setCountry(e.target.value)}>
              {countries.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
            </select>
          </label>
          <label className="fa-field"><span>Postal code</span><input name="postal" required maxLength={16} autoComplete="postal-code" placeholder={country === "IN" ? "110001" : "94110"} /></label>
        </div>
        <label className="fa-field">
          <span>Shipping address</span>
          <textarea name="address" required rows={3} maxLength={400} autoComplete="street-address" placeholder={"Lincoln Elementary School\n1 School Street\nSan Francisco, CA 94110"} />
          <small>Only shown to a school that agrees to send you supplies.</small>
        </label>
      </fieldset>

      <fieldset className="fa-group">
        <legend>How should we verify it?</legend>
        <div className="fa-choices">
          <label className="fa-choice" data-disabled={!domainUsable}>
            <input type="radio" name="method" value="domain" checked={method === "domain"} onChange={() => setMethod("domain")} disabled={!domainUsable} />
            <span>
              <b>School email</b>
              <small>
                {!domainUsable
                  ? `${domain} is a personal email provider, so it cannot vouch for a school.`
                  : schoolDomain
                    ? `${domain} is a school domain. You are verified as soon as you finish.`
                    : `Colleagues at ${domain} join automatically. We check the domain belongs to a school, usually within a day.`}
              </small>
            </span>
          </label>
          <label className="fa-choice">
            <input type="radio" name="method" value="code" checked={method === "code"} onChange={() => setMethod("code")} />
            <span>
              <b>Official school code</b>
              <small>{country === "IN" ? "Your 11-digit UDISE+ code. A reviewer checks it against the UDISE+ registry, usually within a day." : "The code your education ministry or district gives the school. We check it by hand."}</small>
            </span>
          </label>
        </div>
        {method === "code" && (
          <label className="fa-field"><span>{country === "IN" ? "UDISE+ code" : "School code"}</span><input name="code" required inputMode={country === "IN" ? "numeric" : "text"} maxLength={40} placeholder={country === "IN" ? "0710 0100 101" : "School code"} /></label>
        )}
      </fieldset>

      <Submit pending="Setting up…">Finish setup</Submit>
      <Notice state={state} />
      <p className="fa-fine">Signed in as {email}.</p>
    </form>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="ng-btn ng-btn-soft fa-btn-sm"
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1800); } catch { /* clipboard blocked */ }
      }}
    >
      {done ? "Copied" : label}
    </button>
  );
}
