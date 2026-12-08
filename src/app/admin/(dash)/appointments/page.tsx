import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t, pick } from "@/lib/i18n";
import { all } from "@/lib/db";
import { formatDateTime, toLocalInput } from "@/lib/format";
import { updateAppointmentAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

const STATUSES = ["pending", "confirmed", "cancelled", "completed"];

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  await requirePermission("appointments.manage");
  const locale = await getLocale();
  const status = typeof sp.status === "string" ? sp.status : "";
  const params: string[] = [];
  let where = "";
  if (status && STATUSES.includes(status)) {
    where = "WHERE a.status = ?";
    params.push(status);
  }
  const rows = await all<Record<string, any>>(
    `SELECT a.*, p.code AS property_code, p.title_ar AS property_title_ar, p.title_en AS property_title_en, u.name AS assignee
     FROM appointments a
     LEFT JOIN properties p ON p.id = a.property_id
     LEFT JOIN users u ON u.id = a.assigned_to
     ${where}
     ORDER BY a.preferred_at DESC LIMIT 200`,
    params
  );
  const users = await all<{ id: string; name: string }>("SELECT id, name FROM users WHERE active = 1 ORDER BY name");

  return (
    <>
      <div className="admin-head">
        <h1>{t(locale, "admin.appointments")}</h1>
        <div className="seg">
          <Link href="/admin/appointments" aria-pressed={!status}>
            {t(locale, "admin.all")}
          </Link>
          {STATUSES.map((value) => (
            <Link key={value} href={`/admin/appointments?status=${value}`} aria-pressed={status === value}>
              {t(locale, `admin.apptStatus.${value}`)}
            </Link>
          ))}
        </div>
      </div>

      {sp.ok ? <div className="notice notice-ok" style={{ marginBlockEnd: 14 }}>{t(locale, "admin.saved")}</div> : null}

      {rows.length === 0 ? (
        <div className="empty-state">{t(locale, "admin.appointmentsEmpty")}</div>
      ) : (
        <div className="stack" style={{ gap: 14 }}>
          {rows.map((row) => (
            <div className="panel" key={row.id} style={{ margin: 0 }}>
              <div className="row-between" style={{ marginBlockEnd: 10 }}>
                <div>
                  <strong>{row.name}</strong>
                  <div className="tiny muted">
                    <span className="num" dir="ltr">
                      {row.phone}
                    </span>
                    {" · "}
                    {t(locale, "admin.appointmentWhen")}: <span className="num">{formatDateTime(row.preferred_at, locale)}</span>
                  </div>
                </div>
                <span className={`badge ${row.status === "confirmed" ? "badge-ok" : row.status === "cancelled" ? "badge-danger" : "badge-gold"}`}>
                  {t(locale, `admin.apptStatus.${row.status}`)}
                </span>
              </div>

              {row.property_code ? (
                <p className="small" style={{ marginBlockEnd: 8 }}>
                  <span className="muted">{t(locale, "admin.leadProperty")}:</span> <span className="num">{row.property_code}</span> ·{" "}
                  {pick(locale, row.property_title_ar, row.property_title_en)}
                </p>
              ) : null}

              <form action={updateAppointmentAction} className="form-grid" style={{ gap: 10 }}>
                <input type="hidden" name="id" value={row.id} />
                <div className="field">
                  <label htmlFor={`st-${row.id}`}>{t(locale, "admin.status")}</label>
                  <select id={`st-${row.id}`} name="status" className="select" defaultValue={row.status}>
                    {STATUSES.map((value) => (
                      <option key={value} value={value}>
                        {t(locale, `admin.apptStatus.${value}`)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor={`as-${row.id}`}>{t(locale, "admin.assignedTo")}</label>
                  <select id={`as-${row.id}`} name="assigned_to" className="select" defaultValue={row.assigned_to ?? ""}>
                    <option value="">{t(locale, "admin.noAssign")}</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor={`at-${row.id}`}>{t(locale, "admin.appointmentWhen")}</label>
                  <input id={`at-${row.id}`} type="datetime-local" name="preferred_at" className="input" defaultValue={toLocalInput(row.preferred_at)} />
                </div>
                <div className="field">
                  <label htmlFor={`nt-${row.id}`}>{t(locale, "admin.internalNotes")}</label>
                  <input id={`nt-${row.id}`} name="notes" className="input" defaultValue={row.notes ?? ""} />
                </div>
                <div className="full row" style={{ justifyContent: "flex-end" }}>
                  <button type="submit" className="btn btn-outline btn-sm">
                    {t(locale, "admin.save")}
                  </button>
                </div>
              </form>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
