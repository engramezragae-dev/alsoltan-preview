"use client";

import { useActionState } from "react";
import type { ActionState } from "@/app/actions";

export default function LeadForm({
  action,
  dict,
  propertyId,
  propertyLabel,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  dict: Record<string, string>;
  propertyId?: string;
  propertyLabel?: string;
}) {
  const [state, formAction, pending] = useActionState(action, { ok: false } as ActionState);
  const tr = (key: string) => dict[key] ?? key;

  if (state.ok) {
    return (
      <div className="notice notice-ok" role="status">
        <div>
          <strong>{tr("form.leadSuccess")}</strong>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="stack" style={{ gap: 14 }}>
      {propertyId ? <input type="hidden" name="propertyId" value={propertyId} /> : null}
      {propertyLabel ? <p className="tiny muted" style={{ margin: 0 }}>{propertyLabel}</p> : null}

      <div className="form-grid">
        <div className="field">
          <label htmlFor="lead-name">{tr("form.name")}</label>
          <input id="lead-name" name="name" className="input" required autoComplete="name" aria-invalid={!!state.errors?.name} />
          {state.errors?.name ? <span className="field-error">{tr(state.errors.name)}</span> : null}
        </div>
        <div className="field">
          <label htmlFor="lead-phone">{tr("form.phone")}</label>
          <input id="lead-phone" name="phone" className="input" required inputMode="tel" autoComplete="tel" dir="ltr" aria-invalid={!!state.errors?.phone} />
          {state.errors?.phone ? <span className="field-error">{tr(state.errors.phone)}</span> : null}
        </div>
        <div className="field">
          <label htmlFor="lead-whatsapp">
            {tr("form.whatsapp")} <span className="tiny">({tr("common.optional")})</span>
          </label>
          <input id="lead-whatsapp" name="whatsapp" className="input" inputMode="tel" dir="ltr" />
        </div>
        <div className="field">
          <label htmlFor="lead-message">
            {tr("form.message")} <span className="tiny">({tr("common.optional")})</span>
          </label>
          <input id="lead-message" name="message" className="input" />
        </div>
      </div>

      <label className="check" htmlFor="lead-consent">
        <input id="lead-consent" type="checkbox" name="consent" required />
        <span>{tr("form.consent")}</span>
      </label>
      {state.errors?.consent ? <span className="field-error">{tr(state.errors.consent)}</span> : null}

      {state.message && !state.ok ? (
        <div className="notice notice-danger" role="alert">
          {tr(state.message)}
        </div>
      ) : null}

      <div className="row" style={{ justifyContent: "space-between" }}>
        <span className="tiny muted">{tr("form.privacyNote")}</span>
        <button type="submit" className="btn btn-gold" disabled={pending}>
          {pending ? tr("form.sending") : tr("form.submit")}
        </button>
      </div>
    </form>
  );
}
