"use client";

import { useActionState } from "react";
import { loginAction, type AdminState } from "@/app/admin/actions";

export default function LoginForm({ labels }: { labels: Record<string, string> }) {
  const [state, formAction, pending] = useActionState(loginAction, { ok: false } as AdminState);
  const tr = (key: string) => labels[key] ?? key;
  return (
    <form action={formAction} className="stack" style={{ gap: 12 }}>
      <div className="field">
        <label htmlFor="email">{tr("admin.email")}</label>
        <input id="email" name="email" type="email" className="input" required autoComplete="username" dir="ltr" />
      </div>
      <div className="field">
        <label htmlFor="password">{tr("admin.password")}</label>
        <input id="password" name="password" type="password" className="input" required autoComplete="current-password" dir="ltr" />
      </div>
      {state.message ? (
        <div className="notice notice-danger" role="alert">
          {tr(state.message)}
        </div>
      ) : null}
      <button type="submit" className="btn btn-gold btn-block" disabled={pending}>
        {pending ? tr("common.loading") : tr("admin.signIn")}
      </button>
    </form>
  );
}
