"use client";

import { useActionState } from "react";
import { setupAction, type AdminState } from "@/app/admin/actions";

export default function SetupForm({ labels }: { labels: Record<string, string> }) {
  const [state, formAction, pending] = useActionState(setupAction, { ok: false } as AdminState);
  const tr = (key: string) => labels[key] ?? key;
  return (
    <form action={formAction} className="stack" style={{ gap: 12 }}>
      <div className="field">
        <label htmlFor="token">{tr("admin.setupToken")}</label>
        <input id="token" name="token" className="input" required dir="ltr" />
        <span className="tiny muted">{tr("admin.setupTokenHint")}</span>
      </div>
      <div className="field">
        <label htmlFor="name">{tr("form.name")}</label>
        <input id="name" name="name" className="input" required autoComplete="name" />
        {state.errors?.name ? <span className="field-error">{tr(state.errors.name)}</span> : null}
      </div>
      <div className="field">
        <label htmlFor="email">{tr("admin.email")}</label>
        <input id="email" name="email" type="email" className="input" required autoComplete="email" dir="ltr" />
        {state.errors?.email ? <span className="field-error">{tr(state.errors.email)}</span> : null}
      </div>
      <div className="field">
        <label htmlFor="password">{tr("admin.password")}</label>
        <input id="password" name="password" type="password" className="input" required minLength={12} autoComplete="new-password" dir="ltr" />
        <span className="tiny muted">{tr("admin.passwordRule")}</span>
        {state.errors?.password ? <span className="field-error">{tr(state.errors.password)}</span> : null}
      </div>
      {state.message ? (
        <div className="notice notice-danger" role="alert">
          {tr(state.message)}
        </div>
      ) : null}
      <button type="submit" className="btn btn-gold btn-block" disabled={pending}>
        {pending ? tr("common.loading") : tr("admin.createAccount")}
      </button>
    </form>
  );
}
