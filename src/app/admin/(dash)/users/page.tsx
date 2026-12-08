import { requirePermission, ROLES } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { all } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { createUserAction, updateUserAction, deleteUserAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export default async function UsersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const actor = await requirePermission("users.manage");
  const locale = await getLocale();
  const users = await all<{ id: string; email: string; name: string; role: string; active: number; created_at: string; last_login_at: string | null }>(
    "SELECT id, email, name, role, active, created_at, last_login_at FROM users ORDER BY created_at ASC"
  );

  const errorMap: Record<string, string> = {
    name: "form.errorName",
    email: "admin.loginError",
    emailTaken: "admin.emailTaken",
    password: "admin.passwordRule",
    self: "admin.cannotDeleteSelf",
  };

  return (
    <>
      <div className="admin-head">
        <h1>{t(locale, "admin.users")}</h1>
      </div>
      {sp.ok ? <div className="notice notice-ok" style={{ marginBlockEnd: 14 }}>{t(locale, "admin.saved")}</div> : null}
      {sp.err ? <div className="notice notice-danger" style={{ marginBlockEnd: 14 }}>{t(locale, errorMap[String(sp.err)] ?? "admin.error")}</div> : null}

      <div className="panel">
        <h2>{t(locale, "admin.addUser")}</h2>
        <form action={createUserAction} className="form-grid">
          <div className="field">
            <label htmlFor="u-name">{t(locale, "form.name")}</label>
            <input id="u-name" name="name" className="input" required />
          </div>
          <div className="field">
            <label htmlFor="u-email">{t(locale, "admin.email")}</label>
            <input id="u-email" name="email" type="email" className="input" required dir="ltr" />
          </div>
          <div className="field">
            <label htmlFor="u-role">{t(locale, "admin.role")}</label>
            <select id="u-role" name="role" className="select" defaultValue="sales_employee">
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {t(locale, `admin.role.${role}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="u-password">{t(locale, "admin.password")}</label>
            <input id="u-password" name="password" type="password" className="input" required minLength={12} dir="ltr" autoComplete="new-password" />
            <span className="tiny muted">{t(locale, "admin.passwordRule")}</span>
          </div>
          <div className="full row" style={{ justifyContent: "flex-end" }}>
            <button type="submit" className="btn btn-gold btn-sm">
              {t(locale, "admin.createAccount")}
            </button>
          </div>
        </form>
      </div>

      {users.length === 0 ? (
        <div className="empty-state">{t(locale, "admin.usersEmpty")}</div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>{t(locale, "form.name")}</th>
                <th>{t(locale, "admin.email")}</th>
                <th>{t(locale, "admin.role")}</th>
                <th>{t(locale, "admin.lastLogin")}</th>
                <th>{t(locale, "admin.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>
                    {user.name}
                    {user.id === actor.id ? <span className="tiny muted"> (you)</span> : null}
                  </td>
                  <td dir="ltr" className="tiny">
                    {user.email}
                  </td>
                  <td>
                    <form action={updateUserAction} className="inline-form">
                      <input type="hidden" name="id" value={user.id} />
                      <select name="role" className="select" defaultValue={user.role} style={{ width: 150 }}>
                        {ROLES.map((role) => (
                          <option key={role} value={role}>
                            {t(locale, `admin.role.${role}`)}
                          </option>
                        ))}
                      </select>
                      <label className="check">
                        <input type="checkbox" name="active" defaultChecked={!!user.active} />
                        <span className="tiny">{t(locale, "admin.active")}</span>
                      </label>
                      <input name="password" type="password" className="input" placeholder={t(locale, "admin.newPassword")} style={{ width: 140 }} dir="ltr" />
                      <button type="submit" className="btn btn-outline btn-sm">
                        {t(locale, "admin.save")}
                      </button>
                    </form>
                  </td>
                  <td className="tiny num">{user.last_login_at ? formatDateTime(user.last_login_at, locale) : t(locale, "admin.never")}</td>
                  <td>
                    <form action={deleteUserAction}>
                      <input type="hidden" name="id" value={user.id} />
                      <button type="submit" className="btn btn-ghost btn-sm" style={{ color: "var(--danger)" }}>
                        {t(locale, "admin.deleteUser")}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
