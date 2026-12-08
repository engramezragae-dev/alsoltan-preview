"use client";

import { useActionState } from "react";
import type { ActionState } from "@/app/actions";

export default function AppointmentForm({
  action,
  dict,
  propertyId,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  dict: Record<string, string>;
  propertyId?: string;
}) {
  const [state, formAction, pending] = useActionState(action, { ok: false } as ActionState);
  const tr = (key: string) => dict[key] ?? key;

  if (state.ok) {
    return (
      <div className="notice notice-ok" role="status">
        <div>
          <strong>{tr("form.appointmentSuccess")}</strong>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="stack" style={{ gap: 12 }}>
      {propertyId ? <input type="hidden" name="propertyId" value={propertyId} /> : null}
      <div className="field">
        <label htmlFor="apt-name">{tr("form.name")}</label>
        <input id="apt-name" name="name" className="input" required autoComplete="name" />
        {state.errors?.name ? <span className="field-error">{tr(state.errors.name)}</span> : null}
      </div>
      <div className="field">
        <label htmlFor="apt-phone">{tr("form.phone")}</label>
        <input id="apt-phone" name="phone" className="input" required inputMode="tel" autoComplete="tel" dir="ltr" />
        {state.errors?.phone ? <span className="field-error">{tr(state.errors.phone)}</span> : null}
      </div>
      <div className="field">
        <label htmlFor="apt-when">{tr("form.preferredAt")}</label>
        <input id="apt-when" name="preferredAt" type="datetime-local" className="input" required />
        {state.errors?.preferredAt ? <span className="field-error">{tr(state.errors.preferredAt)}</span> : null}
      </div>
      <div className="field">
        <label htmlFor="apt-notes">
          {tr("form.message")} <span className="tiny">({tr("common.optional")})</span>
        </label>
        <textarea id="apt-notes" name="notes" className="textarea" style={{ minHeight: 70 }} />
      </div>

      <label className="check" htmlFor="apt-consent">
        <input id="apt-consent" type="checkbox" name="consent" required />
        <span>{tr("form.consent")}</span>
      </label>
      {state.errors?.consent ? <span className="field-error">{tr(state.errors.consent)}</span> : null}

      {state.message && !state.ok ? (
        <div className="notice notice-danger" role="alert">
          {tr(state.message)}
        </div>
      ) : null}

      <p className="tiny muted" style={{ margin: 0 }}>{tr("form.appointmentIntro")}</p>
      <button type="submit" className="btn btn-gold btn-block" disabled={pending}>
        {pending ? tr("form.sending") : tr("form.submit")}
      </button>
    </form>
  );
}
