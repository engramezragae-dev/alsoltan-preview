import Link from "next/link";
import { requireUser, can } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t, pick } from "@/lib/i18n";
import { adminPropertyList } from "@/lib/properties";
import { formatDateTime, formatPrice } from "@/lib/format";
import { propertyStatusAction, deletePropertyAction } from "@/app/admin/actions";
import Icon from "@/components/Icon";

export const dynamic = "force-dynamic";

const STATUSES = ["all", "draft", "available", "reserved", "sold", "rented", "hidden"];

export default async function AdminProperties({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const user = await requireUser();
  const locale = await getLocale();
  const status = typeof sp.status === "string" ? sp.status : "all";
  const q = typeof sp.q === "string" ? sp.q : "";
  const items = await adminPropertyList(status, q);
  const canManage = can(user.role, "properties.manage");

  return (
    <>
      <div className="admin-head">
        <h1>{t(locale, "admin.properties")}</h1>
        <div className="row" style={{ gap: 8 }}>
          {canManage ? (
            <Link href="/admin/properties/new" className="btn btn-gold btn-sm">
              <Icon name="plus" size={15} /> {t(locale, "admin.newProperty")}
            </Link>
          ) : null}
        </div>
      </div>

      {sp.ok ? <div className="notice notice-ok" style={{ marginBlockEnd: 14 }}>{t(locale, `admin.${sp.ok}`)}</div> : null}
      {sp.err ? <div className="notice notice-danger" style={{ marginBlockEnd: 14 }}>{t(locale, `admin.${sp.err}`)}</div> : null}

      <form className="row" method="get" action="/admin/properties" style={{ marginBlockEnd: 16 }}>
        <div className="field" style={{ minWidth: 180 }}>
          <label htmlFor="status">{t(locale, "admin.status")}</label>
          <select id="status" name="status" className="select" defaultValue={status}>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {value === "all" ? t(locale, "admin.allStatuses") : t(locale, `status.${value}`)}
              </option>
            ))}
          </select>
        </div>
        <div className="field" style={{ minWidth: 220 }}>
          <label htmlFor="q">{t(locale, "admin.search")}</label>
          <input id="q" name="q" className="input" defaultValue={q} placeholder="ALS-0001" />
        </div>
        <button type="submit" className="btn btn-outline btn-sm" style={{ alignSelf: "flex-end" }}>
          {t(locale, "admin.apply")}
        </button>
        <Link href="/admin/properties" className="btn btn-ghost btn-sm" style={{ alignSelf: "flex-end" }}>
          {t(locale, "admin.clear")}
        </Link>
      </form>

      {items.length === 0 ? (
        <div className="empty-state">{t(locale, "admin.propertiesEmpty")}</div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th></th>
                <th>{t(locale, "prop.code")}</th>
                <th>{t(locale, "admin.properties")}</th>
                <th>{t(locale, "admin.status")}</th>
                <th>{t(locale, "prop.price")}</th>
                <th>{t(locale, "admin.featured")}</th>
                <th>{t(locale, "admin.created")}</th>
                <th>{t(locale, "admin.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((property) => (
                <tr key={property.id}>
                  <td>
                    {property.cover ? <img src={property.cover} alt="" className="thumb" /> : <div className="thumb skeleton" />}
                  </td>
                  <td className="num">{property.code}</td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{pick(locale, property.title_ar, property.title_en)}</div>
                    <div className="tiny muted">
                      {t(locale, property.purpose === "sale" ? "common.buy" : "common.rent")}
                      {property.is_demo ? ` · ${t(locale, "admin.demoData")}` : ""}
                    </div>
                  </td>
                  <td>
                    <span
                      className={`badge ${property.status === "available" ? "badge-ok" : property.status === "reserved" ? "badge-gold" : ""}`}
                    >
                      {t(locale, `status.${property.status}`)}
                    </span>
                  </td>
                  <td className="num">{formatPrice(property.price, property.currency, locale)}</td>
                  <td>{property.is_featured ? <Icon name="star" size={15} /> : "—"}</td>
                  <td className="tiny num">{formatDateTime(property.updated_at, locale)}</td>
                  <td>
                    <div className="row-actions">
                      <Link href={`/admin/properties/${property.id}`} className="btn btn-outline btn-sm">
                        {t(locale, "common.edit")}
                      </Link>
                      <Link href={`/properties/${property.slug}`} className="btn btn-ghost btn-sm" target="_blank">
                        {t(locale, "admin.previewProperty")}
                      </Link>
                      {canManage ? (
                        <>
                          <form action={propertyStatusAction}>
                            <input type="hidden" name="id" value={property.id} />
                            <input type="hidden" name="action" value={property.status === "hidden" ? "publish" : "unpublish"} />
                            <button type="submit" className="btn btn-ghost btn-sm">
                              {property.status === "hidden" ? t(locale, "admin.publish") : t(locale, "admin.unpublish")}
                            </button>
                          </form>
                          <form action={propertyStatusAction}>
                            <input type="hidden" name="id" value={property.id} />
                            <input type="hidden" name="action" value={property.is_featured ? "unfeature" : "feature"} />
                            <button type="submit" className="btn btn-ghost btn-sm">
                              {property.is_featured ? t(locale, "admin.unfeature") : t(locale, "admin.feature")}
                            </button>
                          </form>
                          <form action={deletePropertyAction}>
                            <input type="hidden" name="id" value={property.id} />
                            <button type="submit" className="btn btn-ghost btn-sm" style={{ color: "var(--danger)" }}>
                              {t(locale, "common.delete")}
                            </button>
                          </form>
                        </>
                      ) : null}
                    </div>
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
