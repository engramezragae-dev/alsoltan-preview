import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t, pick } from "@/lib/i18n";
import { all } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { updateLeadAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

const STATUSES = ["new", "contacted", "interested", "negotiation", "converted", "not_interested"];

export default async function LeadsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  await requirePermission("leads.manage");
  const locale = await getLocale();
  const status = typeof sp.status === "string" ? sp.status : "";
  const params: string[] = [];
  let where = "";
  if (status && STATUSES.includes(status)) {
    where = "WHERE l.status = ?";
    params.push(status);
  }
  const leads = await all<Record<string, any>>(
    `SELECT l.*, p.code AS property_code, p.title_ar AS property_title_ar, p.title_en AS property_title_en, u.name AS assignee
     FROM leads l
     LEFT JOIN properties p ON p.id = l.property_id
     LEFT JOIN users u ON u.id = l.assigned_to
     ${where}
     ORDER BY l.created_at DESC LIMIT 200`,
    params
  );
  const users = await all<{ id: string; name: string }>("SELECT id, name FROM users WHERE active = 1 ORDER BY name");

  return (
    <>
      <div className="admin-head">
        <h1>{t(locale, "admin.leads")}</h1>
        <div className="seg">
          <Link href="/admin/leads" aria-pressed={!status}>
            {t(locale, "admin.all")}
          </Link>
          {STATUSES.map((value) => (
            <Link key={value} href={`/admin/leads?status=${value}`} aria-pressed={status === value}>
              {t(locale, `admin.leadStatus.${value}`)}
            </Link>
          ))}
        </div>
      </div>

      {sp.ok ? <div className="notice notice-ok" style={{ marginBlockEnd: 14 }}>{t(locale, "admin.saved")}</div> : null}

      {leads.length === 0 ? (
        <div className="empty-state">{t(locale, "admin.leadsEmpty")}</div>
      ) : (
        <div className="stack" style={{ gap: 14 }}>
          {leads.map((lead) => (
            <div className="panel" key={lead.id} style={{ margin: 0 }}>
              <div className="row-between" style={{ marginBlockEnd: 10 }}>
                <div>
                  <strong>{lead.name}</strong>
                  <span className="tiny muted"> · {formatDateTime(lead.created_at, locale)}</span>
                  <div className="tiny muted">
                    <span className="num" dir="ltr">
                      {lead.phone}
                    </span>
                    {lead.whatsapp ? (
                      <span className="num" dir="ltr">
                        {" "}
                        · WA {lead.whatsapp}
                      </span>
                    ) : null}
                    {lead.source ? ` · ${lead.source}` : ""}
                  </div>
                </div>
                <span className="badge">{t(locale, `admin.leadStatus.${lead.status}`)}</span>
              </div>

              {lead.property_code ? (
                <p className="small" style={{ marginBlockEnd: 8 }}>
                  <span className="muted">{t(locale, "admin.leadProperty")}:</span>{" "}
                  <span className="num">{lead.property_code}</span> · {pick(locale, lead.property_title_ar, lead.property_title_en)}
                </p>
              ) : null}
              {lead.message ? (
                <p className="small" style={{ marginBlockEnd: 10 }}>
                  <span className="muted">{t(locale, "admin.leadMessage")}:</span> {lead.message}
                </p>
              ) : null}

              <form action={updateLeadAction} className="form-grid" style={{ gap: 10 }}>
                <input type="hidden" name="id" value={lead.id} />
                <div className="field">
                  <label htmlFor={`status-${lead.id}`}>{t(locale, "admin.leadStatus")}</label>
                  <select id={`status-${lead.id}`} name="status" className="select" defaultValue={lead.status}>
                    {STATUSES.map((value) => (
                      <option key={value} value={value}>
                        {t(locale, `admin.leadStatus.${value}`)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor={`assignee-${lead.id}`}>{t(locale, "admin.assignedTo")}</label>
                  <select id={`assignee-${lead.id}`} name="assigned_to" className="select" defaultValue={lead.assigned_to ?? ""}>
                    <option value="">{t(locale, "admin.noAssign")}</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor={`follow-${lead.id}`}>{t(locale, "admin.followUp")}</label>
                  <input id={`follow-${lead.id}`} type="date" name="follow_up_at" className="input" defaultValue={lead.follow_up_at ? String(lead.follow_up_at).slice(0, 10) : ""} />
                </div>
                <div className="field">
                  <label htmlFor={`notes-${lead.id}`}>{t(locale, "admin.internalNotes")}</label>
                  <input id={`notes-${lead.id}`} name="internal_notes" className="input" defaultValue={lead.internal_notes ?? ""} />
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
