import { requirePermission } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { all } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function LogsPage() {
  await requirePermission("logs.view");
  const locale = await getLocale();
  const logs = await all<{ id: string; actor_name: string; action: string; entity: string; summary: string; created_at: string }>(
    "SELECT id, actor_name, action, entity, summary, created_at FROM activity_logs ORDER BY created_at DESC LIMIT 200"
  );

  return (
    <>
      <div className="admin-head">
        <h1>{t(locale, "admin.logs")}</h1>
        <span className="tiny muted">{t(locale, "admin.showing", { count: String(logs.length) })}</span>
      </div>

      {logs.length === 0 ? (
        <div className="empty-state">{t(locale, "admin.activity.empty")}</div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>{t(locale, "admin.logWhen")}</th>
                <th>{t(locale, "admin.logActor")}</th>
                <th>{t(locale, "admin.logAction")}</th>
                <th>{t(locale, "admin.logEntity")}</th>
                <th>{t(locale, "admin.logSummary")}</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="tiny num">{formatDateTime(log.created_at, locale)}</td>
                  <td className="small">{log.actor_name || "—"}</td>
                  <td className="tiny">{log.action}</td>
                  <td className="tiny">{log.entity}</td>
                  <td className="small">{log.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
