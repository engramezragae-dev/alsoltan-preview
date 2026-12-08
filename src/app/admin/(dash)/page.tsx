import Link from "next/link";
import { requireUser, can } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t, pick } from "@/lib/i18n";
import { all, count } from "@/lib/db";
import { statusCounts } from "@/lib/properties";
import { demoListingCount } from "@/lib/demo";
import { getSettings, demoModeOn } from "@/lib/settings";
import { formatDateTime } from "@/lib/format";
import { seedDemoAction, removeDemoAction } from "@/app/admin/actions";
import Icon from "@/components/Icon";

export const dynamic = "force-dynamic";

export default async function AdminOverview({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const user = await requireUser();
  const locale = await getLocale();
  const counts = await statusCounts();
  const leadsTotal = await count("SELECT CAST(COUNT(*) AS INTEGER) AS c FROM leads");
  const leadsNew = await count("SELECT CAST(COUNT(*) AS INTEGER) AS c FROM leads WHERE status = 'new'");
  const apptTotal = await count("SELECT CAST(COUNT(*) AS INTEGER) AS c FROM appointments");
  const apptPending = await count("SELECT CAST(COUNT(*) AS INTEGER) AS c FROM appointments WHERE status = 'pending'");
  const demoCount = await demoListingCount();
  const settings = await getSettings();
  const demoOn = demoModeOn(settings);
  const logs = await all<{ id: string; actor_name: string; action: string; summary: string; created_at: string }>(
    "SELECT id, actor_name, action, summary, created_at FROM activity_logs ORDER BY created_at DESC LIMIT 12"
  );

  const kpis = [
    { label: t(locale, "admin.totalListings"), value: counts.total, href: "/admin/properties" },
    { label: t(locale, "admin.available"), value: counts.available, href: "/admin/properties?status=available" },
    { label: t(locale, "admin.reserved"), value: counts.reserved, href: "/admin/properties?status=reserved" },
    { label: t(locale, "admin.sold"), value: counts.sold, href: "/admin/properties?status=sold" },
    { label: t(locale, "admin.rented"), value: counts.rented, href: "/admin/properties?status=rented" },
    { label: t(locale, "admin.hiddenCount"), value: counts.hidden + counts.draft, href: "/admin/properties?status=hidden" },
    { label: t(locale, "admin.leadsCount"), value: leadsTotal, href: can(user.role, "leads.manage") ? "/admin/leads" : "/admin" },
    { label: t(locale, "admin.pendingLeads"), value: leadsNew, href: can(user.role, "leads.manage") ? "/admin/leads?status=new" : "/admin" },
    { label: t(locale, "admin.appointmentsCount"), value: apptTotal, href: can(user.role, "appointments.manage") ? "/admin/appointments" : "/admin" },
    { label: t(locale, "admin.pending"), value: apptPending, href: can(user.role, "appointments.manage") ? "/admin/appointments?status=pending" : "/admin" },
  ];

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>{t(locale, "admin.overview")}</h1>
          <p className="tiny muted" style={{ margin: 0 }}>
            {t(locale, "admin.overviewHelp")}
          </p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          {demoOn ? <span className="badge badge-demo">{t(locale, "admin.demoBadge")}</span> : null}
          <Link href="/admin/properties/new" className="btn btn-gold btn-sm">
            <Icon name="plus" size={15} /> {t(locale, "admin.newProperty")}
          </Link>
        </div>
      </div>

      {sp.ok === "demoSeeded" ? <div className="notice notice-ok" style={{ marginBlockEnd: 16 }}>{t(locale, "admin.demoSeed")} · {sp.n}</div> : null}
      {sp.ok === "demoRemoved" ? (
        <div className="notice notice-ok" style={{ marginBlockEnd: 16 }}>
          {t(locale, "admin.demoRemovedN", { count: String(sp.n ?? 0) })}
        </div>
      ) : null}

      <div className="kpi-grid">
        {kpis.map((kpi) => (
          <Link key={kpi.label} href={kpi.href} className="kpi">
            <b className="num">{kpi.value}</b>
            <span>{kpi.label}</span>
          </Link>
        ))}
      </div>

      <div className="admin-grid-2">
        <div className="panel">
          <h2>{t(locale, "admin.recentActivity")}</h2>
          {logs.length ? (
            <div className="stack" style={{ gap: 10 }}>
              {logs.map((log) => (
                <div key={log.id} className="row-between" style={{ gap: 10, alignItems: "flex-start" }}>
                  <div>
                    <div className="small">{log.summary}</div>
                    <div className="tiny muted">
                      {log.actor_name || "—"} · {log.action}
                    </div>
                  </div>
                  <span className="tiny muted num">{formatDateTime(log.created_at, locale)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="small muted">{t(locale, "admin.activity.empty")}</p>
          )}
        </div>

        <div className="panel">
          <h2>{t(locale, "admin.demoGroup")}</h2>
          <p className="small muted">{t(locale, "admin.demoSeedHint")}</p>
          <p className="small">{t(locale, "admin.demoCount", { count: String(demoCount) })}</p>
          {can(user.role, "demo.manage") ? (
            <div className="row" style={{ gap: 8 }}>
              <form action={seedDemoAction}>
                <button type="submit" className="btn btn-outline btn-sm">
                  {t(locale, "admin.demoSeed")}
                </button>
              </form>
              {demoCount > 0 ? (
                <form action={removeDemoAction}>
                  <button type="submit" className="btn btn-sm" style={{ background: "var(--danger)" }}>
                    {t(locale, "admin.removeDemo")}
                  </button>
                </form>
              ) : null}
            </div>
          ) : null}
          <hr style={{ border: 0, borderTop: "1px solid var(--line)", marginBlock: 16 }} />
          <p className="tiny muted" style={{ margin: 0 }}>
            {pick(locale, settings.get("demo_notice_ar")?.value, settings.get("demo_notice_en")?.value)}
          </p>
        </div>
      </div>
    </>
  );
}
